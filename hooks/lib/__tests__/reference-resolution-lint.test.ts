import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";
import {
  pluginRoot,
  WORKBENCH_PRESENT,
  isPlaceholder,
  report,
  scanRecordCitations,
  workbenchIndex,
  circleDirs,
  GATE_KINDS,
  RECORD_EXAMPLE_FILES,
  scanCitationTokens,
  markdownFilesUnder,
  partition,
  fencedContentLines,
  type Violation,
  type CitationKind,
} from "./helpers/citation-scan.js";

// ---------------------------------------------------------------------------
// Reference-resolution lint gate (Circle 260805-2005-textschicht-gegen-code-
// nachziehen, plan step 14 — the review's "cheapest structural investment").
//
// The plugin's shipped text surfaces cite four kinds of targets, and all four
// have gone stale in measured numbers. This gate resolves every reference it
// can read mechanically and fails on a dangling one:
//
//   (a) plugin-file paths — `rules/<name>.md`, `agents/<name>.md`,
//       `hooks/lib/<name>.ts`, the bare `lib/<name>.ts` spelling (how the hook
//       modules are imported; resolves against `hooks/`, `resolveToken`),
//       `bin/<name>`, … — checked for existence against the repo tree. A
//       `$VAR/<path>` spelling is checked with the variable stripped PROVIDED
//       the variable is declared in ROOT_VARS as naming the plugin tree; an
//       undeclared variable in front of a plugin-shaped path FAILS rather than
//       being skipped. A `./rules/...` spelling is the CONSUMING project's rule
//       directory by convention and is never checked here. `path:N` in backticks
//       is REFUSED: a line number is not a pointer in living text (issue 260906-0335).
//   (b) section-heading anchors in the adjacent form `` `file.md` `## Section` ``
//       — or a `.ts`/`bin/` file's header comment, chained `, `## Y`` included
//       (issue 261002-0926) — the cited heading must exist in the cited file (prefix match; heading
//       LEVEL is not compared). A bare `## X` with no file on the line is
//       ambiguous between "see section X" and "write a section named X", so it
//       is out of scope by design. A citation WRAPPED at a line break (file token
//       ending one line, heading opening the next) is read joined (issue 260911-0752).
//   (c) workbench-record citations — `260806-0015_*_<slug>.md` and its
//       store-/Circle-/`shared/`-prefixed forms, plus bare Circle-directory
//       citations. The grammar is decision D1's wildcard form (the `*` at the
//       marker position matches any state marker); a citation carrying an exact
//       marker whose record exists only under a DIFFERENT marker is the stale-
//       marker class, and the failure says to rewrite the position to `_*_`.
//       The parser lives in `./helpers/citation-scan.ts`, because a second
//       caller runs the same grammar over the workbench itself
//       (`workbench-citation-lint.test.ts`); its header carries the grammar.
//   (d) slash commands — `/fusion:<name>` must name `skills/<name>/SKILL.md` or a RETIRED_COMMANDS key (issue 260916-2145); existence only, no count.
//
// THE WORKBENCH BOUND: class (c) resolves against THIS repo's own
// `fusion-workbench/` tree, because the records the shipped texts cite are
// fusion's own development records and a consuming project never runs this
// suite. Absent the workbench, class (c) degrades to syntax-only and a describe
// block below records the degradation instead of passing silently.
//
// Exemptions are by PATTERN first (an allowlist swallows real defects): a token
// carrying placeholder syntax is a template, not a reference; a class-(c)
// token on a blockquote line sits in a worked example; one following `e.g.`
// within the SAME clause is an announced illustration (the clause, not the
// line, is the bound — issue 260806-1031); a slug containing `foo` is
// fabricated; `rules/decision-record-examples.md` is exempt wholesale. What
// remains is the enumerated EXAMPLE_PATHS list for class (a), with a reason per
// entry and a guard test asserting none of them exists in the tree.
//
// This is a guard, not a fixer (rules/critical-stance.md §2): it reads and
// asserts, it never rewrites a text.
// ---------------------------------------------------------------------------

// --- the scanned surface ---------------------------------------------------

interface SurfaceFile {
  rel: string;
  abs: string;
  /** when set, only lines matching it are scanned — bin scripts and install.sh
   *  (`# …`), hooks/lib TS sources (`// …`, `/* …`, `* …`). Absent: all lines. */
  commentRe?: RegExp;
  /** true: only class (c) record citations are scanned. hooks/lib comments are
   *  classifier documentation, dense with fabricated path operands that class
   *  (a) would each need an EXAMPLE_PATHS entry for; record citations are the
   *  class that measurably rots there (issue 260805-1839). */
  recordsOnly?: boolean;
}

const SH_COMMENT_RE = /^\s*#/;
const TS_COMMENT_RE = /^\s*(?:\/\/|\/\*|\*)/;

/** `markdownFilesUnder`, with `rel` re-anchored on the plugin root. */
function mdFilesUnder(dir: string): SurfaceFile[] {
  return markdownFilesUnder(join(pluginRoot, dir)).map((f) => ({ ...f, rel: `${dir}/${f.rel}` }));
}

function surface(): SurfaceFile[] {
  const files: SurfaceFile[] = [
    ...mdFilesUnder("rules"),
    ...mdFilesUnder("agents"),
    ...mdFilesUnder("docs"),
    ...mdFilesUnder("templates"),
  ];
  for (const d of readdirSync(join(pluginRoot, "skills"))) {
    const abs = join(pluginRoot, "skills", d, "SKILL.md");
    if (existsSync(abs)) files.push({ rel: `skills/${d}/SKILL.md`, abs });
  }
  for (const f of readdirSync(pluginRoot)) {
    if (/^README.*\.md$/.test(f) || f === "CLAUDE.md") {
      files.push({ rel: f, abs: join(pluginRoot, f) });
    }
  }
  // bin header comments + install.sh comments — shell scripts only (bin/monitor
  // is a compiled binary; a script is recognised by its shebang).
  for (const f of readdirSync(join(pluginRoot, "bin"))) {
    const abs = join(pluginRoot, "bin", f);
    if (!statSync(abs).isFile()) continue;
    const head = readFileSync(abs).subarray(0, 2).toString("utf-8");
    if (head === "#!") files.push({ rel: `bin/${f}`, abs, commentRe: SH_COMMENT_RE });
  }
  const inst = join(pluginRoot, "install.sh");
  if (existsSync(inst)) files.push({ rel: "install.sh", abs: inst, commentRe: SH_COMMENT_RE });
  // hooks/lib TS sources, comment lines only, class (c) only (recordsOnly above): the docstrings cite the decision records
  // that shaped the guard, which rot like the markdown surface's. Code lines stay out: their literals are classifier inputs, not references.
  for (const f of readdirSync(join(pluginRoot, "hooks", "lib"))) {
    const abs = join(pluginRoot, "hooks", "lib", f);
    if (!statSync(abs).isFile() || !f.endsWith(".ts")) continue;
    files.push({ rel: `hooks/lib/${f}`, abs, commentRe: TS_COMMENT_RE, recordsOnly: true });
  }
  // The hook and CLI entrypoints one directory up, on the same terms, carried across only on 2026-08-16: `hooks/review-coverage.ts:52` cited a
  // record moved to `_d_`, and the gate was green because `surface()` stopped at `hooks/lib` (issue 260811-1755).
  for (const f of readdirSync(join(pluginRoot, "hooks"))) {
    const abs = join(pluginRoot, "hooks", f);
    if (!statSync(abs).isFile() || !f.endsWith(".ts")) continue;
    files.push({ rel: `hooks/${f}`, abs, commentRe: TS_COMMENT_RE, recordsOnly: true });
  }
  return files;
}

/** The lines of a file this gate reads: all lines, or comment lines only. */
function scannedLines(f: SurfaceFile): { line: number; text: string }[] {
  const out: { line: number; text: string }[] = [];
  readFileSync(f.abs, "utf-8")
    .split("\n")
    .forEach((raw, i) => {
      if (f.commentRe && !f.commentRe.test(raw)) return;
      out.push({ line: i + 1, text: raw });
    });
  return out;
}

// `Violation`, `report()` and `isPlaceholder()` come from class (c)'s helper, so the classes cannot drift on what a finding looks like.

// --- class (a): plugin-file paths ------------------------------------------

// The guard documentation's fabricated command operands, plus two documented
// oddities. Every entry carries its reason, and a test below asserts that no
// entry exists in the tree — which is what keeps this list unable to swallow a
// reference to a real file.
// An entry leaves with its last citation, which the "no dead weight" test below
// catches: `rules/x.md`, `rules/old.md`, `rules/retired/old.md` went on 2026-08-12
// with the protected-path half, `rules/relevant-file.md` on 2026-08-16 with the
// decision-governed check whose README-hooks example it was.
const EXAMPLE_PATHS: Record<string, string> = {
  // Renamed at v12.0.0; a pre-v12 upgrade note, which is history, cites each.
  ...Object.fromEntries(["shaper", "planner", "reconciler"].map((n) => [`agents/${n}.md`, "renamed v12.0.0; an upgrade note cites it"])),
  "bin/fu": "removed v3.20.0; CLAUDE.md names it as history, deliberately",
  "bin/fusion-state-drift":
    "removed 2026-08-15 with the counters it measured; the surviving "  +
    "`bin/fusion-staging-drift` row in CLAUDE.md names it as history, "  +
    "deliberately — same shape as `bin/fu` above",
  "rules/context-manifest.yaml":
    "the CONSUMING project's manifest (./rules/context-manifest.yaml); " +
    "fusion-workbench-conventions.md spells it bare in the exit-code table",
  // Deleted hook modules that README-hooks.md names ON PURPOSE, in the sections
  // that exist precisely because the modules do not: a reader of an older tree,
  // an older copy of that file or an existing events.jsonl comes there looking
  // for them. Same shape as `bin/fu` above — history, deliberately — and they
  // became visible only when the `lib/…` spelling entered the gate's scope
  // (issue 260812-1407). Each is DEAD WEIGHT the moment its section is
  // rewritten to stop naming it, which the "still referenced" test below is
  // what catches.
  "lib/bash-mutation-guard.ts":
    "removed 2026-08-07; the shell-write classifier, named in README-hooks' " +
    "account of the protected-path half's first generation",
  "lib/protected-snapshot.ts":
    "removed 2026-08-12 with the protected-path half; named in that section's " +
    "'what went with it, by name' list and in the guard-state-file row",
  "lib/rules-write-exemption.ts":
    "removed 2026-08-12 with the protected-path half; named in the same list",
  "lib/fs-locator.ts":
    "removed 2026-08-12 with the protected-path half; named in the same list",
  "lib/reverted-copy.ts":
    "removed 2026-08-12 with the protected-path half; named in the same list",
  "lib/state-drift.ts":
    "removed 2026-08-15 with the session counters it measured; named in the " +
    "state-file, git and review-coverage rows as where their code came from " +
    "and as the every-tool-call slot nothing occupies now",
  "lib/escalation.ts":
    "removed 2026-08-16 with the halt and the consecutive-block counter; " +
    "named in README-hooks' account of that removal and in its Origin table, " +
    "where the port it came from is still worth naming",
};

// The shape of a path inside the plugin tree, held as a source string because
// it is needed in two forms: with the "not mid-path" lookbehind, to find such
// paths in running prose (PLUGIN_PATH_RE), and anchored, to ask whether the
// remainder of a `$VAR/`-rooted token is one (PLUGIN_SHAPE_RE) — there the
// variable has already supplied the root, so there is nothing to look behind.
// `lib` is in the alternation because prose cites a hook module by its import
// spelling (`lib/config.ts`); `resolveToken` below is what makes that token
// resolve under `hooks/`, and it is the single place the mapping is written, so
// the scanner and the EXAMPLE_PATHS guard cannot disagree about where a token
// lives.
const PLUGIN_PATH_BODY =
  "(?:rules|agents|skills|docs|hooks|bin|templates|stilwerk|lib)\\/" +
  "[A-Za-z0-9<>$*{}…][A-Za-z0-9._<>$*{}…\\/-]*[A-Za-z0-9>}]" +
  "|\\.claude-plugin\\/plugin\\.json|README(?:-[a-z]+)?\\.md|CLAUDE\\.md" +
  "|install\\.sh|settings\\.json";

// A path-shaped token under a plugin directory, not preceded by `./` (the
// consuming-project spelling), `/` (mid-path), or a word character. First and
// last characters must be alphanumeric so `rules/x.md:72` captures the path
// without the line suffix and a bare `rules/` (prose) never matches.
const PLUGIN_PATH_RE = new RegExp("(?<![A-Za-z0-9_.\\/-])(" + PLUGIN_PATH_BODY + ")", "g");

/** The same shape, anchored: is this whole token a path into the plugin tree? */
const PLUGIN_SHAPE_RE = new RegExp("^(?:" + PLUGIN_PATH_BODY + ")$");

/** Where a citation token resolves in the tree. One spelling needs a mapping:
 *  a bare `lib/…` names a hook module, which lives under `hooks/`. Everything
 *  else is already repo-root-relative and passes through unchanged. */
function resolveToken(token: string): string {
  return token.startsWith("lib/") ? "hooks/" + token : token;
}

/**
 * Every `$VAR` that stands in front of a plugin-tree-shaped path anywhere in
 * the scanned surface, and what that variable names:
 *
 *   `true`   — it names the plugin tree. The remainder is a plugin path and is
 *              existence-checked exactly like a bare one.
 *   a string — it names something else, and the string is the reason. The
 *              token is skipped.
 *
 * A `$VAR/` token whose variable appears in NEITHER position, and whose
 * remainder IS plugin-shaped, is a **violation** — not a skip. That is the one
 * behavioural difference from the predecessor of this constant, which was a
 * regex naming two variables and silently skipping every other. When session
 * `260810-1646` introduced a third, `$FUSION_SRC`, eight citations of
 * `agents/orchestrator.md` left the existence check and the suite stayed green
 * from end to end: coverage shrank and nothing turned red. Eight is the
 * measured count (`skills/setup/SKILL.md` five, `skills/next/SKILL.md` three) —
 * the commit and the first record both said seven. A gate that enumerates what
 * it recognises and skips the rest cannot report its own coverage shrinking, so
 * this one fails on the unrecognised name instead, and the failure names both
 * remedies.
 *
 * THE BOUND, stated rather than implied: a token under an unrecognised variable
 * whose remainder is NOT plugin-shaped stays skipped, deliberately — it is not
 * a class-(a) reference at all. Every `bin/fusion-paths` resolver key is that
 * case, and the separation was measured over the whole surface before it was
 * relied on: `$WORKBENCH`, `$WB` and the nine `$OUT_*` keys carry workbench
 * store paths (`$OUT_ISSUE/<stamp>_o_<slug>.md`, `$WORKBENCH/monitor`) and
 * never a `rules/…`, `agents/…` or `bin/…` remainder. So the two classes part
 * on the REMAINDER, and no list of resolver-key names belongs here. What the
 * gate would still miss is a new root variable used ONLY in front of a path
 * that no plugin directory could hold — which is to say, not a plugin citation.
 */
const ROOT_VARS: Record<string, true | string> = {
  FUSION_PLUGIN_ROOT: true,
  CLAUDE_PLUGIN_ROOT: true,
  // the source root the skills resolve once at Setup — the work tree inside
  // this repository, the install everywhere else, and a copy of this same
  // plugin tree either way.
  FUSION_SRC: true,
  // No non-plugin entry stands here today. The last one, STASH_DIR, went with
  // the stash skills on 2026-08-15; the "load-bearing" test below is therefore
  // vacuous until a shadowing variable reappears, and it goes live again with
  // the first one that does. The BEHAVIOUR of the reason-string arm is not
  // vacuous, though — `scanPluginPaths` takes its table as an argument, so the
  // case below drives the arm from a locally-declared entry rather than needing
  // a real inhabitant here (issue 260815-1251).
};

// `$VAR/<path>` for ANY variable. The variable is captured and classified
// against ROOT_VARS rather than being written into the pattern, which is what
// makes an unrecognised name reportable instead of unmatchable.
const ROOT_VAR_RE =
  /\$\{?([A-Za-z_][A-Za-z0-9_]*)\}?\/([A-Za-z0-9][A-Za-z0-9._\/-]*[A-Za-z0-9])/g;

function scanPluginPaths(
  rel: string,
  lines: { line: number; text: string }[],
  /** The root-variable table. A parameter, not a closed-over constant, so a
   *  test can exercise an arm the shipped table has no inhabitant for. */
  rootVars: Record<string, true | string> = ROOT_VARS,
): { violations: Violation[]; resolved: number } {
  const violations: Violation[] = [];
  let resolved = 0;
  for (const { line, text } of lines) {
    // `unknownRoot` set = the token was found behind a variable ROOT_VARS does
    // not classify, and is reported as that rather than resolved.
    const candidates: { token: string; unknownRoot?: string; lineRef?: boolean }[] = [];
    PLUGIN_PATH_RE.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = PLUGIN_PATH_RE.exec(text)) !== null) candidates.push({ token: m[1], lineRef: text[m.index - 1] === "`" && /^:\d+(?:-\d+)?`/.test(text.slice(m.index + m[0].length)) });
    ROOT_VAR_RE.lastIndex = 0;
    while ((m = ROOT_VAR_RE.exec(text)) !== null) {
      const [, rootVar, rest] = m;
      const names = rootVars[rootVar];
      if (typeof names === "string") continue; // declared as naming something else
      if (names === true) candidates.push({ token: rest }); // the plugin tree: resolve
      else if (PLUGIN_SHAPE_RE.test(rest)) candidates.push({ token: rest, unknownRoot: rootVar });
    }
    for (const { token, unknownRoot, lineRef } of candidates) {
      if (isPlaceholder(token) || token.includes("*") || token.includes("…")) continue;
      if (lineRef) {
        violations.push({ file: rel, line, token: `${token}:N`, problem: "cites a line number, which every edit above that line moves silently", fix: "cite a heading anchor or name the symbol; a line number is not a pointer in living text" });
        continue;
      }
      if (unknownRoot) {
        violations.push({
          file: rel,
          line,
          token: `$${unknownRoot}/${token}`,
          problem:
            `'$${unknownRoot}' is not a root variable this gate classifies, so the ` +
            `plugin path behind it was never checked to exist — coverage shrinks here ` +
            `silently, which is the defect this branch exists to prevent`,
          fix:
            `declare ${unknownRoot} in ROOT_VARS: 'true' if it names the plugin tree ` +
            `(the path is then existence-checked like any other), or a reason string if ` +
            `it names something else (the citation is then skipped, and the string says why)`,
        });
        continue;
      }
      if (token in EXAMPLE_PATHS) continue;
      if (existsSync(join(pluginRoot, resolveToken(token)))) {
        resolved++;
        continue;
      }
      violations.push({
        file: rel,
        line,
        token,
        problem: "names a plugin file that does not exist in the tree",
        fix:
          "fix the path (or, for a consuming-project file, spell it ./rules/…; " +
          "for a deliberate fabricated example, add it to EXAMPLE_PATHS with a reason)",
      });
    }
  }
  return { violations, resolved };
}

// --- class (b): section-heading anchors -------------------------------------

// The file token may carry a `$VAR/` root; it is classified against ROOT_VARS
// exactly as `scanPluginPaths` classifies one, so the two scanners agree on the
// shape (issue 260824-1506: four `$FUSION_SRC/`-rooted anchors went unchecked). A `.ts` or `bin/` file token is read against its header comment, and
// a chained `` , `## Y` `` / `` and `## Y` `` after a match is a further heading of the same file (issue 261002-0926).
const ANCHOR_RE =
  /`(?:\$\{?([A-Za-z_][A-Za-z0-9_]*)\}?\/)?([A-Za-z0-9._\/-]+\.(?:md|ts)|bin\/[A-Za-z0-9._-]+)`\s*(?:→\s*)?`(#{1,6}) ([^`]+)`/g;
const CHAIN_RE = /(?:,\s*(?:and\s+|or\s+)?|\s+(?:and|or)\s+)`#{1,6} ([^`]+)`/y;

/** All shipped .md files, for unique-basename resolution of a bare `file.md`. */
function shippedMd(): Map<string, string[]> {
  const byBase = new Map<string, string[]>();
  for (const f of surface()) {
    if (f.commentRe) continue;
    const base = f.rel.split("/").pop()!;
    byBase.set(base, [...(byBase.get(base) ?? []), f.rel]);
  }
  return byBase;
}

function headingsOf(relPath: string): string[] {
  const re = relPath.endsWith(".md") ? /^#{1,6}\s+(.*?)\s*$/ : /^\s*(?:\*|\/\/|#)\s+#{1,6}\s+(.*?)\s*$/; // `* ## X`, `// ## X`, `# ## X`
  return readFileSync(join(pluginRoot, relPath), "utf-8")
    .split("\n")
    .map((l) => l.match(re)?.[1])
    .filter((h): h is string => h !== undefined);
}

function scanHeadingAnchors(
  rel: string,
  lines: { line: number; text: string }[],
  byBase: Map<string, string[]>,
): { violations: Violation[]; resolved: number } {
  const violations: Violation[] = [];
  let resolved = 0;
  for (const [i, { line, text }] of lines.entries()) {
    // A citation wrapped at the line break (issue 260911-0752) is read joined; only the match spanning the seam counts, so nothing is counted twice.
    const next = lines[i + 1]?.text.replace(/^\s*(?:#|\/\/|\*)?\s*/, "") ?? "";
    const wrapped = /(?:\.md|\.ts|bin\/[\w.-]+)`\s*(?:→\s*)?$/.test(text) && /^(?:→\s*)?`#{1,6} /.test(next);
    for (const [t, seam] of wrapped ? ([[text, 0], [`${text} ${next}`, text.length]] as const) : ([[text, 0]] as const)) {
    ANCHOR_RE.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = ANCHOR_RE.exec(t)) !== null) {
      if (seam > 0 && (m.index >= seam || m.index + m[0].length <= seam)) continue;
      const [, rootVar, fileTok, , headingText] = m;
      if (rootVar !== undefined && ROOT_VARS[rootVar] !== true) continue; // not the plugin tree
      const heads = [headingText];
      CHAIN_RE.lastIndex = ANCHOR_RE.lastIndex;
      for (let c; (c = CHAIN_RE.exec(t)) !== null; ANCHOR_RE.lastIndex = CHAIN_RE.lastIndex) heads.push(c[1]);
      if (isPlaceholder(fileTok)) continue;
      // Resolve the file: as a path from the repo root, else as a unique
      // basename among the shipped .md surface. A basename that resolves to
      // neither is a runtime/workbench artifact (orchestrator-live.md, a plan
      // document) whose headings are not shipped — out of scope by design.
      let target: string | null = null;
      if (fileTok.includes("/") || existsSync(join(pluginRoot, fileTok))) {
        target = existsSync(join(pluginRoot, resolveToken(fileTok))) ? resolveToken(fileTok) : null;
        if (target === null) continue; // dangling path: class (a) already reports it
      } else {
        const hits = byBase.get(fileTok) ?? [];
        if (hits.length !== 1) continue;
        target = hits[0];
      }
      const hs = headingsOf(target);
      for (const ht of heads.filter((h) => !isPlaceholder(h))) {
        if (hs.some((h) => h === ht || h.startsWith(ht))) { resolved++; continue; }
        violations.push({ file: rel, line, token: `\`${fileTok}\` \`## ${ht}\``, problem: `no heading in ${target} equals or starts with '${ht}'`, fix: "update the cited heading (prefix match is enough) or the target file" });
      }
    }
    }
  }
  return { violations, resolved };
}

// --- class (c): workbench-record citations ----------------------------------
//
// The parser is `./helpers/citation-scan.ts` (see the header note under class
// (c)). Imported here rather than defined: `scanRecordCitations`, and, for the
// fixtures below, `workbenchIndex`, `circleDirs` and `RECORD_EXAMPLE_FILES`.

// --- class (d): slash-command tokens ----------------------------------------
// `/fusion:<name>` must name `skills/<name>/SKILL.md` or a key here: a retired name a shipped text still mentions, with what
// removed it. Guarded twice below like EXAMPLE_PATHS, so a fresh pointer to a retired name stays red unless a mention already keeps
// its key. No resolved figure by design (existence, not a count); the name opens on a letter, so the placeholder never matches (issue 260916-2145).
const RETIRED_COMMANDS: Record<string, string> = {
  direct: "deleted 07961552 (v11); agents/requirements-designer.md names it as removed",
  "migrate-workbench-v2": "retired at v2.6.0 (40ca86db); the conventions name it as retired",
};
const COMMAND_RE = /(?<![A-Za-z0-9_])\/fusion:([a-z][a-z0-9-]*)/g;
function scanCommands(rel: string, lines: { line: number; text: string }[]): Violation[] {
  return lines.flatMap(({ line, text }) => [...text.matchAll(COMMAND_RE)]
    .filter((m) => !(m[1] in RETIRED_COMMANDS) && !existsSync(join(pluginRoot, "skills", m[1], "SKILL.md")))
    .map((m) => ({ file: rel, line, token: m[0], problem: "names a slash command with no skills/<name>/SKILL.md", fix: "name a command that exists, or add the name to RETIRED_COMMANDS with what removed it" })));
}

// --- the gate ---------------------------------------------------------------

// How many references each class resolved, pinned to a committed number rather
// than floored. A floor can only notice coverage ARRIVING: when eight citations
// of `agents/orchestrator.md` left the existence check behind an unclassified
// `$FUSION_SRC`, and again when 34 `lib/…` citations turned out never to have
// been in scope at all, the floor stayed green through both, and no floor placed
// anywhere would have caught them — high enough to see a departure is brittle
// against every legitimate edit, low enough to be robust is blind (issue
// 260810-2149; the mechanism is decision 260810-2032's baseline pin applied to a
// number instead of to prose).
// EVERY MOVE IS STILL ATTRIBUTED HERE, above the constant — but the log stopped accumulating in a
// file the growth bound measures BY THE LINE, so the older entries roll verbatim into this
// workbench's `shared/analyses/` and are read there; roll the older ones again when these grow long
// (decision `260822-1229`, option 2), and ROLL, NEVER DROP — the two 2026-08-29 entries dropped on
// 2026-09-04 were recovered verbatim the same day into `shared/analyses/260904-2202-reference-resolution-pin-re-approval-log-the-two-dropped-2026-08-29-entries.md`
// (defect `260904-2044_*_two-pin-re-approval-entries-were-dropped-instead-of-rolled-into-the-log-the-header-prescribes.md`).
// Entries 1 to 25 (2026-08-16 to 2026-08-22, 418 lines) `shared/analyses/260822-1318-reference-resolution-pin-re-approval-log-entries-1-to-25.md`; 26 to 40 (2026-08-22 to 2026-08-23, 92 lines) `shared/analyses/260824-2121-reference-resolution-pin-re-approval-log-entries-26-to-40.md`; 41 to 54 (2026-08-24 to 2026-09-01, 19 lines) `shared/analyses/260910-0512-reference-resolution-pin-re-approval-log-entries-41-to-54.md`; 55 to 72 (2026-09-05 to 2026-09-13, 18 lines, rolled 2026-09-15 to pay for the commit-lock defect cases on a surface at zero margin) `shared/analyses/260915-1930-reference-resolution-pin-re-approval-log-entries-55-to-72.md`; the two 2026-09-09 entries (the v10.26.0 release and Circle 260909-1700 step B2, 2 lines, rolled 2026-09-15 to pay for the `**Active spec/plan:**` entry on the same zero margin) `shared/analyses/260915-2006-reference-resolution-pin-re-approval-log-the-two-2026-09-09-entries.md`; the five 2026-09-08 entries dropped whole at b3649305 (1692 to 1707, recovered 2026-09-22 with a corrected entry for 22d6f839, whose own opened at a figure the pin never held) `260922-1040-reference-resolution-pin-re-approval-log-the-2026-09-08-entries-dropped-at-b3649305.md`.
// `records` left the pin on 2026-08-24 (issue 260816-0725): that class resolves
// against the workbench, which the archive step rewrites in the ordinary course
// of a session, so its count moved with housekeeping and not with text. The
// class is still scanned and a dangling record still fails above; the corpus
// itself is `workbench-citation-lint.test.ts`'s to measure.
// Re-approved 2026-09-15 (the settling commit: `/fusion:cleanup` Step 2 and `/fusion:commit` step 6 now commit the event log alone after their splits, and Step 3's push condition stops naming a clean tree): paths 1535 -> 1538, anchors 235 -> 237, stampBare unmoved. FIVE ADDED TOKENS, NO REMOVAL, AND MEASURED BY SWAPPING THE TWO EDITED FILES BACK TO HEAD IN PLACE RATHER THAN BY SUBTRACTION. With HEAD's copies of `skills/cleanup/SKILL.md` and `skills/commit/SKILL.md` and every other working-tree change left standing, the gate resolves 1535/235/11 exactly — so the other modified files account for nothing and the whole delta is these two. The added tokens are `rules/commit-lock.md` with its `### The lock writes the commit event` anchor in each body (+2 paths, +2 anchors) and `rules/workbench-tracking.md` in the cleanup push step (+1 path), which is what the new text cites to say why a clean tree is not the precondition. The cuts that funded the bytes — the two worked commit-message examples, the cleanup Notes section, two dead Safety bullets — carried no citation, so nothing cancels.
// Re-approved 2026-12-14 (package 261214-2140, plan 261214-2148 steps 1 and 2, the resolver `hooks/lib/record-path.ts` behind `fusion-record show|list` and the path flags of `fusion-write`): paths 2285 -> 2290, anchors and stampBare unmoved. Measured, not inferred: with every edited file at HEAD and the new files present the gate resolves 2285, and each token below was knocked out alone to confirm it counts. `bin/fusion-record` +3: `hooks/dist/record-args.js` and `lib/record-path.ts` in the usage paragraph, `hooks/dist` in exit 3; its code line naming `$here/../hooks/dist/record-args.js` is not counted. `bin/fusion-write` +1: `hooks/lib/record-path.ts` in the header. `README-hooks.md` +1: the new hooks/lib table row `lib/record-path.ts`. No other scanned file changed the count. Re-approved 2026-11-28 (package 261119-0905, plan 261127-2243 step 4, release 13.6.1, the docs on delivery after a push and the watch's endings): paths 2284 -> 2285, anchors 398 -> 399, stampBare unmoved. All in `docs/campaign.md` `## The two watches`: the restated exits are replaced by a citation of the helper header, `bin/fusion-campaign` `## probe and watch` (+1 path, +1 anchor); `docs/upgrading-to-v13.md` gained no reference, and no other scanned file changed. Re-approved 2026-11-26 (package 261119-0905, plan 261119-1248 step 11, release 13.6.0, the help skill's update topic): paths 2282 -> 2284, anchors 399 -> 398, stampBare unmoved. All in `skills/help/SKILL.md`, rendered from `catalog/profiles/skill-help/parts/21-claude.md`: the new "Coming from 13.5.1" paragraph names `bin/fusion-campaign`, `$FUSION_SRC/docs/campaign.md` and `$FUSION_SRC/docs/upgrading-to-v13.md` (+3 paths); the dropped oldest paragraph, "Coming from 13.0.0 to 13.3.8", took `$FUSION_SRC/rules/context-lean-claude-md.md` and its `### Relocating in a consuming project` anchor with it (-1 path, -1 anchor); no other scanned file changed. Re-approved 2026-11-24 (package 261119-0905, amendment plan 261123-1000 step 4, variant (a): the campaign skill's report-mode watch and the steering acts and the answer committed and pushed in the turn they are confirmed): paths 2279 -> 2282, anchors and stampBare unmoved. All in `skills/campaign/SKILL.md`: Step 6's report paragraph names `$FUSION_PLUGIN_ROOT/bin/fusion-tmp`, `$FUSION_PLUGIN_ROOT/bin/fusion-commit-lock` and `$FUSION_PLUGIN_ROOT/bin/fusion-campaign` for the commit route, its message written to a file and its index emptied first (+3 paths); the rewritten Step 9 keeps its one `fusion-campaign` path and its `## probe and watch` citation, and Step 8 added none. Measured by counting the `$FUSION_PLUGIN_ROOT/bin/` tokens of the skill body before and after (fusion-campaign 12 -> 13, fusion-commit-lock 0 -> 1, fusion-tmp 0 -> 1, the rest unmoved); no other scanned file changed, and the live tree resolves 2282/399/12. Re-approved 2026-11-21 (package 261119-0905, plan 261119-1248 step 8, the docs on the lane handover, the questions to the centre and the two watches): paths 2269 -> 2279, anchors 396 -> 399, stampBare unmoved. `docs/campaign.md` gains the sections on the handover, the questions, the watches and the absent message, citing `agents/orchestrator.md`, `skills/campaign/SKILL.md`, `bin/fusion-campaign` and `hooks/lib/campaign-watch.ts` with their headings (+6 paths, +3 anchors); the 13.6.0 section of `docs/upgrading-to-v13.md` names `docs/campaign.md` twice (+2 paths); the `campaign.ts` and `bin/fusion-campaign` rows of `README-hooks.md` name the watch module (+2 paths); `README-agents.md` moved nothing. Measured by overlaying the working-tree files one at a time onto a `git archive HEAD` copy in the scratchpad: HEAD 2269/396; +campaign page 2275/399; +upgrade note 2277/399; +README-agents 2277/399; +README-hooks 2279/399, and the live tree resolves 2279/399/12. Re-approved 2026-11-21 (package 261119-0905, plan 261119-1248 step 7, the campaign skill's peer-question rows, `answer` step and watch, with the seventh `SKILL_HEAD_ROOM` raise): paths 2266 -> 2269, anchors and stampBare unmoved. `skills/campaign/SKILL.md` names `$FUSION_PLUGIN_ROOT/bin/fusion-campaign` in Step 8's `answer` line and Step 9's `watch` line (+2 paths); the raise entry in `README-hooks.md` names `skills/campaign/SKILL.md` (+1 path). Measured by overlaying the working-tree files one at a time onto a `git archive HEAD` copy in the scratchpad: HEAD 2266/396; +skill body 2268/396; +README-hooks 2269/396; `surface-growth-bound.test.ts`, its golden and `catalog/` (not scanned) moved nothing, and the live tree resolves 2269/396/12. Re-approved 2026-11-21 (package 261119-0905, plan 261119-1248 step 6, the orchestrator's lane handover, questions to the centre and the wait, with the cut that keeps its dispatch path inside its baseline): paths 2261 -> 2266, anchors and stampBare unmoved. All in `agents/orchestrator.md`: the Setup `sync --read` bullet names `$FUSION_PLUGIN_ROOT/bin/fusion-campaign` twice and the wait under `## Human approval rules` once (+3 paths); the condensed `[ -x ]` guard paragraph of Setup step 5 now points at `rules/fusion-workbench-conventions.md` and the condensed lock-form paragraph of `### Step 4 — commit` at `rules/commit-lock.md` (+2 paths); the three cut paragraphs carried no path or anchor citation, and the record citation of the guard paragraph stays. Measured by overlaying the working-tree files one at a time onto a `git archive HEAD` copy in the scratchpad: HEAD 2261/396; +orchestrator 2266/396; the regenerated golden and `catalog/` (not scanned) moved nothing, and the live tree resolves 2266/396/12. Re-approved 2026-11-20 (package 261119-0905, plan 261119-1248 step 5, the `answer` write): paths 2257 -> 2261, anchors and stampBare unmoved. The step's code alone: the `hooks/lib/campaign-write.ts` header's `## The answer write` (it cites `lib/campaign.ts`, `lib/record-write.ts` and `bin/fusion-write`) and the `bin/fusion-campaign` header's `answer` entry and the sentences the new sub-command made false (`bin/fusion-write`, `bin/fusion-identity`), the spec and plan cited by storeless basename, which count toward `records`; measured on the live tree, nothing outside those two files and `hooks/campaign.ts` edited. Re-approved 2026-11-20 (package 261119-0905, plan 261119-1248 step 4, `probe` and `watch`): paths 2251 -> 2257, anchors and stampBare unmoved. Two halves of +3 each. The step's code: the new `hooks/lib/campaign-watch.ts` header, the `hooks/campaign.ts` header naming `lib/campaign-watch.ts`, and the `bin/fusion-campaign` header's `## probe and watch` section (+3 paths, measured on the live tree after a first draft's `analyses/`-prefixed citation of the step 1 analysis was corrected to the storeless basename, which counts toward `records`). The `README-hooks.md` lib-table row for `lib/campaign-watch.ts` that `derivable-enumerations-lint.test.ts` requires, approved into this step's scope by the orchestrator, cites `lib/campaign-watch.ts`, `bin/fusion-campaign` and `bin/fusion-tmp` (+3 paths). Re-approved 2026-11-11 (package 261110-1335, the issue on the citation sweep rewriting a review an evidence record binds): paths 2250 -> 2251, anchors 395 -> 396, stampBare unmoved. The one sentence added to `catalog/profiles/reviewer/parts/13-claude.md` and rendered into `agents/reviewer.md` cites `rules/fusion-workbench-conventions.md` by `## Filename Patterns` (+1 path, +1 anchor). Measured by overlaying the working-tree files one at a time onto a `git archive HEAD` copy in the scratchpad: HEAD 2250/395/12; +reviewer 2251/396/12; `README-hooks.md`, `bin/fusion-citation-sweep` (its header cites the issue by storeless basename, which counts toward `records`; a first draft wrote the bare stamp and moved stampBare to 13, corrected before this entry), `hooks/citation-sweep.ts`, `hooks/lib/__tests__/citation-sweep.test.ts` and the catalog part moved nothing, and the live tree resolves 2251/396/12. Re-approved 2026-11-11 (package 261110-1335, the issue on the `campaign_read` emitter named bash and its duplicated `utcStamp`): paths 2247 -> 2250, anchors 394 -> 395, stampBare unmoved. Two commits and one edit share the delta. HEAD already resolved 2249/395 against the pin of 2247/394: commit `849d59fc` (the `README-agents.md` migration note dated to v3.15.0) cites `docs/campaign.md` by `## What travels` and names `bin/fusion-campaign` once (+2 paths, +1 anchor) and was committed without re-approving; the commit between, `9254ee16` in `agents/orchestrator.md`, added no citation. This edit's `README-hooks.md` `## Files` row for `lib/orchestrator-events.ts` now names `hooks/lib/campaign-sync.ts` as the `campaign_read` emitter where it named `bin/fusion-campaign` alone (+1 path). Measured by overlaying the working-tree files one at a time onto a `git archive HEAD` copy in the scratchpad: HEAD 2249/395; +README-hooks 2250/395; +`hooks/lib/orchestrator-events.ts` and `hooks/lib/campaign-sync.ts` 2250/395 (hook sources are read for record citations only), and the live tree resolves 2250/395/12. Re-approved 2026-11-10 (package 261108-1924 plan step 21, the 13.5.0 release surfaces): paths 2237 -> 2247, anchors 393 -> 394, stampBare unmoved. In `skills/help/SKILL.md` `### 4. Update` the 13.5.0 paragraph cites `$FUSION_SRC/docs/campaign.md`, `$FUSION_SRC/docs/upgrading-to-v13.md`, `bin/fusion-campaign` and `bin/fusion-write` once each (+4 paths) and replaced the 13.2.0 paragraph, which cited nothing; the new `docs/upgrading-to-v13.md` 13.5.0 section names `docs/campaign.md` and `bin/fusion-campaign` twice each, `bin/fusion-write` once and `agents/orchestrator.md` by `### Step 4 — commit` (+6 paths, +1 anchor); its `codec/` paths are outside the path pattern and count nothing. Measured by overlaying the working-tree files one at a time onto a `git archive HEAD` copy in the scratchpad: HEAD 2237/393; +help 2241/393; +docs 2247/394; `.claude-plugin/plugin.json`, the catalog parts (not scanned) and the regenerated golden moved nothing, and the live tree resolves 2247/394/12. Re-approved 2026-11-10 (package 261108-1924 plan step 20, the skill's remaining sub-commands, `docs/campaign.md` and the sixth `SKILL_HEAD_ROOM` raise): paths 2202 -> 2237, anchors 390 -> 393, stampBare unmoved. `skills/campaign/SKILL.md` now names `bin/fusion-campaign` thirteen times where it named it four, `bin/fusion-write` twice and `bin/fusion-identity` once (+12 paths); the new `docs/campaign.md` names `skills/campaign/SKILL.md`, `agents/orchestrator.md` and `hooks/lib/campaign.ts` twice each, `bin/fusion-campaign` and `bin/fusion-write` twice each, `hooks/lib/campaign-cut.ts`, `hooks/lib/campaign-write.ts`, `hooks/lib/campaign-sync.ts`, `rules/fusion-workbench-conventions.md` and `docs/messages-between-checkouts.md` once each (+14 paths), the orchestrator by `### Step 4 — commit` twice and the conventions file by `## Work packages` (+3 anchors); the `README-agents.md` table row names `docs/campaign.md` (+1 path); in `README-hooks.md` the `campaign.ts` row names `lib/campaign-cut.ts`, `lib/campaign-write.ts` and `lib/campaign-sync.ts`, the `bin/fusion-campaign` roster row names their `hooks/lib/` paths, and the raise entry names `skills/campaign/SKILL.md` and `bin/fusion-campaign` (+8 paths). Measured by overlaying the working-tree files one at a time onto a `git archive HEAD` copy in the scratchpad: HEAD 2202/390; +skill body 2214/390; +docs 2228/393; +README-agents 2229/393; +README-hooks 2237/393; `surface-growth-bound.test.ts` and its golden moved nothing, `catalog/` is not scanned, and the live tree resolves 2237/393/12. Re-approved 2026-11-10 (package 261108-1924 plan step 15, the cut `bin/fusion-campaign cut --checkouts N`): paths 2191 -> 2202, anchors and stampBare unmoved. The `bin/fusion-campaign` header's new `## cut` section, its output page and its "What it touches" paragraph name `hooks/lib/work-graph.ts`, `hooks/lib/campaign-cut.ts`, `bin/fusion-work-order` and `hooks/lib/campaign-write.ts` once each and `bin/fusion-tmp` twice (+6 paths); the `README-hooks.md` `## Files` row for `lib/campaign-cut.ts` names that module, `bin/fusion-campaign`, `lib/campaign.ts`, `lib/work-graph.ts` and `lib/campaign-write.ts` once each (+5 paths). Measured by overlaying the working-tree files one at a time onto a `git archive HEAD` copy in the scratchpad with the new module in place, since the citations of it resolve only once it exists: HEAD 2191/390; `hooks/campaign.ts`, `hooks/lib/campaign.ts` and `hooks/lib/campaign-cut.ts` 2191/390 (hook sources are read for record citations only); +bin 2197/390; +README-hooks 2202/390; the two tests, the fixture helper and the regenerated golden moved nothing, and the live tree resolves 2202/390/12. Re-approved 2026-11-10 (package 261108-1924 plan step 19, the orchestrator's commit step gains the sync call and the rule on hashes): paths 2182 -> 2191, anchors and stampBare unmoved. `agents/orchestrator.md` `### Step 4 — commit` sub-step 5a names `$FUSION_PLUGIN_ROOT/bin/fusion-campaign` twice, its five-types paragraph names `bin/fusion-campaign` once, and the event table's `campaign_read` row names it once more (+4 paths, the row measured on the live tree 2190 -> 2191 after the first three); the `rules/commit-lock.md` sentence on the settling commit names `bin/fusion-campaign` (+1 path); the `README-hooks.md` `lib/orchestrator-events.ts` row names `bin/fusion-commit-lock` and `bin/fusion-campaign`, and its `bin/monitor` row names `lib/orchestrator-events.ts` and `bin/fusion-campaign` (+4 paths). Measured by overlaying the working-tree files one at a time onto a `git archive HEAD` copy in the scratchpad: HEAD 2182/390; +`hooks/lib/orchestrator-events.ts` 2182/390 (hook sources are read for record citations only); +orchestrator 2185/390; +commit-lock 2186/390; +README-hooks 2190/390; the issue narrative moved nothing, and the live tree resolves 2191/390/12. Re-approved 2026-11-10 (package 261108-1924 plan step 17, the commit-cycle read `bin/fusion-campaign sync`): paths 2174 -> 2182, anchors 389 -> 390, stampBare unmoved. The `bin/fusion-campaign` header's new `## sync` section names `agents/orchestrator.md` by `### Step 4 — commit` (+1 path, +1 anchor), `hooks/lib/campaign-sync.ts`, `bin/fusion-identity` and `bin/fusion-tmp` once each (+3 paths); the `README-hooks.md` `## Files` row for `lib/campaign-sync.ts` names that module, `bin/fusion-campaign`, `lib/campaign.ts` and `bin/fusion-commit-lock` once each (+4 paths). Measured by overlaying the working-tree files one at a time onto a `git archive HEAD` copy in the scratchpad with the new module in place, since the two citations of it resolve only once it exists: HEAD 2174/389; `hooks/campaign.ts`, `hooks/lib/campaign.ts`, `hooks/lib/campaign-sync.ts` and the two tests 2174/389 (hook sources are read for record citations only); +bin 2178/390; +README-hooks 2182/390, and the live tree resolves 2182/390/12. Re-approved 2026-11-09 (package 261108-1924 plan step 16b, the steering writes of `bin/fusion-campaign`): paths 2165 -> 2174, anchors and stampBare unmoved. The `bin/fusion-campaign` header's new `## The steering writes` section and exit rows 8 and 9 name `hooks/lib/campaign-write.ts` once, `bin/fusion-claimed-package` three times and `bin/fusion-tmp` twice where one mention stood (+5 paths); the `README-hooks.md` `## Files` row for `lib/campaign-write.ts` names that module, `bin/fusion-campaign`, `bin/fusion-claimed-package` and `bin/fusion-tmp` once each (+4 paths). Measured by overlaying the working-tree files one at a time onto a `git archive HEAD` copy in the scratchpad with the new module in place, since the two citations of it resolve only once it exists: HEAD 2165/389; +bin 2170/389; +README-hooks 2174/389; `hooks/campaign.ts`, `hooks/lib/campaign.ts`, `hooks/lib/campaign-write.ts`, their build and the new test moved nothing of their own (hook sources are read for record citations only), and the live tree resolves 2174/389/12. Re-approved 2026-11-09 (package 261108-1924 plan step 8, the skill `/fusion:campaign` and the fifth `SKILL_HEAD_ROOM` raise): paths 2151 -> 2165, anchors 387 -> 389, stampBare unmoved. The new `skills/campaign/SKILL.md` names `bin/fusion-campaign` four times, `bin/fusion-workbench-root` and `bin/fusion-paths` once each, `rules/fusion-workbench-conventions.md` twice and `rules/user-facing-output.md` once (+9 paths), the conventions file by `## Project language` and `## Path Resolution` (+2 anchors); the `README-agents.md` table row and roster sentence name `skills/campaign/SKILL.md` once and `bin/fusion-campaign` twice (+3 paths); the raise entry in `README-hooks.md` names `skills/campaign/SKILL.md` and `bin/fusion-campaign` (+2 paths). Measured by overlaying the working-tree files one at a time onto a `git archive HEAD` copy in the scratchpad: HEAD 2151/387; +skill body 2160/389; +README-agents 2163/389; +README-hooks 2165/389; `catalog/` (which this gate does not scan), `surface-growth-bound.test.ts` and its golden moved nothing, and the live tree resolves 2165/389/12. Re-approved 2026-11-09 (package 261108-1924 plan step 7b, the campaign helper and its reduced overview): paths 2127 -> 2151, anchors 385 -> 387, stampBare unmoved. The new `bin/fusion-campaign` header cites the programs and modules it stands on (+13 paths), two of them by heading, `bin/fusion-forum` `## Why there is no timeout` and `## The state vocabulary` (+2 anchors); `README-hooks.md` gained the `campaign.ts` row under `## Files`, the `lib/campaign.ts` row and the `bin/fusion-campaign` roster row (+11 paths). Measured by overlaying the working-tree files one at a time onto a `git archive HEAD` copy in the scratchpad: HEAD 2127/385; +`hooks/campaign.ts`, `hooks/lib/campaign.ts`, their build, the new test, `.gitignore` and the issue narrative 2127/385 (hook sources are read for record citations only); +bin 2140/387; +README-hooks 2151/387. Re-approved 2026-11-09 (package 261108-1924 plan step 2, the campaign store in the layout): paths 2124 -> 2127, anchors 382 -> 385, stampBare unmoved. The paragraph on the three frozen stores moved from `rules/fusion-workbench-conventions.md` `## fusion-workbench Layout` to `rules/workbench-tracking.md` `## Frozen stores the tree no longer names`, taking its four path citations along (`skills/cadence/SKILL.md`, `skills/archive/SKILL.md`, `hooks/lib/staging-drift.ts`, `hooks/lib/citation-scan.ts`): conventions -4 paths, then +1 path and +1 anchor for the sentence left pointing at the new heading; tracking +4 paths with the paragraph, +1 path and +1 anchor for the sentence naming where it came from; `rules/workbench-path-resolution.md` +1 path and +1 anchor in the new `OUT_CAMPAIGN` row of `## The key table`, which cites the layout section. Measured by overlaying the working-tree files one at a time onto a `git archive HEAD` copy in the scratchpad: HEAD 2124/382, +conventions 2121/382 (its pointer's anchor resolves only once the heading exists), +tracking 2126/384, +path-resolution 2127/385; `bin/fusion-stores`, `bin/fusion-paths`, the two hook sources and the four test files moved nothing. The per-file split of the first two is read from the added and removed citations. The follow-up edits of the same step, two rows of `README-hooks.md` and the comment above `FROZEN_PREFIXES` in `hooks/lib/citation-corpus.ts`, were measured on the live tree before and after and left 2127/385/12 standing, so the pin is what the final tree measures. Re-approved 2026-10-29 (13.4.0, package 261027-2242 plan step 9): paths 2123 -> 2124, anchors and stampBare unmoved; in `skills/help/SKILL.md` `### 4. Update` the 13.4.0 paragraph, which cites `$FUSION_SRC/docs/upgrading-to-v13.md` (+1), replaced the 13.1.11 one, which cited nothing. Attributed by reading the added and removed citations. Re-approved 2026-10-29 (package 261027-2242, the follow-up revise of review 261029-0647): paths 2122 -> 2123, anchors and stampBare unmoved; the `docs/upgrading-to-v13.md` 13.4.0 **Programs.** bullet cites the header of `bin/fusion-tmp` (+1, that file 43 -> 44 paths). The narrative basename the header's Bash-measurement paragraph cites counts toward `records`, which the assertion does not compare. Corrected 2026-10-29 by review 261029-1255 finding C2, which counted each file's paths with `PLUGIN_PATH_RE` at `5c7a1487` and `628b1d9d`; the entry first credited the narrative citation. Re-approved 2026-10-29 (package 261027-2242, the pre-release revise of review 261028-2204): paths 2116 -> 2122, stampBare 11 -> 12, anchors unmoved; the scratchpad-denial sentences cite `bin/fusion-tmp` from `README.md`, `docs/upgrading-to-v13.md` and the `skills/check/SKILL.md` `permissions` question (+3), `permissions` §2 now targets the `settings=` file of `$FUSION_PLUGIN_ROOT/bin/fusion-tmp` check (+1), the `bin/fusion-tmp` header names `README.md` (+1), the `README-agents.md` launcher bullet names `docs/upgrading-to-v13.md` (+1), and the header cites plan 261027-2252 by bare stamp (+1 stampBare). Attributed by reading the added citations, not by swapping a live file. Re-approved 2026-10-28 (package 261027-2242 plan step 8): paths 2107 -> 2116, anchors 379 -> 382, stampBare unmoved; the docs pass cites the new module and helper where each change is read: `README-hooks.md` `## Files` rows for `session-start.ts`, `tracker.ts` and `lib/temp-paths.ts` (+4 paths), the `README-agents.md` installer bullet citing the package narrative and `README-hooks.md` `## Files` (+1 path, +1 anchor), the `README.md` launcher paragraph citing `README-agents.md` `## Releasing` (+1 path, +1 anchor), and the `docs/upgrading-to-v13.md` 13.4.0 section citing `rules/fusion-workbench-conventions.md` `## Intermediate files`, `bin/fusion-tmp` and `README.md` (+3 paths, +1 anchor). Measured by overlaying the working-tree files one at a time onto a `git archive HEAD` copy in the scratchpad: HEAD 2107/379, +README-hooks 2111/379, +README-agents 2112/380, +README.md 2113/381, +upgrading 2116/382. Re-approved 2026-10-28 (package 261027-2242 plan step 7): paths 2103 -> 2107, anchors and stampBare unmoved; `bin/fusion-tmp` is now called by `skills/setup/SKILL.md` `## Step 0t` (+1) and by `skills/check/SKILL.md` in the `tmp` block, the `tmp` repair sentence and `permissions` §2 item 4 (+3). Measured by overlaying the working-tree files one at a time onto a `git archive HEAD` copy in the scratchpad: HEAD 2103, +setup 2104, +check 2107, +bin/fusion-tmp header 2107. Re-approved 2026-10-28 (package 261027-2242 plan step 6): paths 2102 -> 2103, anchors and stampBare unmoved; the launcher comment `install.sh` writes above its temp exports names `bin/fusion-tmp` (+1). Measured in a scratch clone: with HEAD's `install.sh` back in place the gate resolved 2102 exactly, so the whole delta is that file. Re-approved 2026-10-28 (package 261027-2242 plan step 4): paths 2096 -> 2102, anchors 378 -> 379, stampBare unmoved; the commit-message and archive paths now resolve their directory through `bin/fusion-tmp`: `agents/orchestrator.md` `### Step 4 — commit` item 3 names it (+1) and cites `rules/fusion-workbench-conventions.md` `## Intermediate files` (+1 path, +1 anchor), `skills/commit/SKILL.md` and `skills/cleanup/SKILL.md` name it once each (+2), and `skills/archive/SKILL.md` names it in both of its `C=` lines (+2). Attributed by reading the added citations, not by swapping a live file. Re-approved 2026-10-28 (package 261027-2242 plan step 3): paths 2095 -> 2096, anchors and stampBare unmoved; the new `rules/fusion-workbench-conventions.md` `## Intermediate files` section cites `bin/fusion-tmp`, its only citation (+1). Re-approved 2026-10-28 (package 261027-2242 plan step 2): paths 2090 -> 2095, anchors and stampBare unmoved; the new `bin/fusion-tmp` header names `hooks/lib/temp-paths.ts` and `hooks/lib/__tests__/fusion-tmp.test.ts` (+2), and `README-hooks.md` gained the `lib/temp-paths.ts` and `bin/fusion-tmp` rows (+3). Measured by overlaying the working-tree files one at a time onto a `git archive HEAD` copy in the scratchpad: module, build and test 2090, +bin 2092, +README-hooks 2095; with those two header names replaced the bin step resolved 2090. Re-approved 2026-10-24 (issue 261024-1005, the five statements the 13.3.4 install documentation pass left): stampBare 12 -> 11, paths and anchors unmoved; `README-agents.md` `## Releasing` step 4 now cites `260816-1707_*_which-install-path-is-the-authoritative-one-for-end-users.md` by its storeless basename in place of the bare stamp the entry below admitted. Measured by running the gate over the working tree: 2090/378/11. Re-approved 2026-10-24 (analysis 261024-0606, the install/update/release documentation pass): paths 2089 -> 2090, anchors 377 -> 378, stampBare 11 -> 12; `CLAUDE.md` `## What this is` now names `install.sh` (+1 path), `skills/help/SKILL.md` `### 4. Update` now sends the release flow to `$FUSION_SRC/README-agents.md` `## Releasing` in place of the source repo's `CLAUDE.md` (paths net 0, +1 anchor), and `README-agents.md` `## Releasing` step 4 cites decision `260816-1707` by bare stamp (+1 stampBare). Measured by overlaying the working-tree files one at a time onto a `git archive HEAD` copy in the scratchpad, never by swapping a live file: HEAD 2089/377/11, +README-agents 2089/377, +CLAUDE.md 2090/377, +help 2090/378, the rest unmoved. Re-approved 2026-10-21 (package 261020-0917 plan step 7): paths 2087 -> 2089, anchors 376 -> 377, stampBare unmoved; the `README-hooks.md` `session-start.ts` row gained the weight-line sentence, which cites `bin/fusion-claude-md-weight` and `rules/context-lean-claude-md.md` `### Relocating in a consuming project` (+2 paths, +1 anchor); the `skills/check/SKILL.md` clause cites nothing. Attributed by reading the added citations, not by swapping a live file. Re-approved 2026-10-20 (package 261020-0917 plan step 6): paths 2071 -> 2087, anchors and stampBare unmoved; the new `bin/fusion-checks-due` header cites four plugin paths, `skills/setup/SKILL.md` Step 0 now calls `$FUSION_PLUGIN_ROOT/bin/fusion-checks-due` and names `bin/fusion-checks-due` in place of the inline due computation (+2), and `README-hooks.md` gained the `checks-due.ts`, `lib/checks-due.ts` and `bin/fusion-checks-due` rows and a longer `session-start.ts` row (+10). Measured by overlaying the working-tree files one at a time onto a `git archive HEAD` copy in the scratchpad, never by swapping a live file: HEAD 2071, the hook sources and their build 2071, +bin 2075, +setup 2077, +README-hooks 2087. Re-approved 2026-10-20 (package 261020-0917 plan step 5): paths 2069 -> 2071, anchors 375 -> 376, stampBare unmoved; `rules/context-lean-claude-md.md` gained `### Relocating in a consuming project`, which cites `bin/fusion-rules`, and the `README-hooks.md` `### The bin/ helper roster` row for `bin/fusion-claude-md-weight` now cites `rules/context-lean-claude-md.md` `### Relocating in a consuming project`. Attributed by reading the added citations, not by swapping HEAD's copies in place (the dispatch forbade swapping a live file): +1 path in the rule file, +1 path and +1 anchor in the README row. Re-approved 2026-10-20 (package 261020-0917 plan step 3): paths 2066 -> 2069, anchors 374 -> 375, stampBare unmoved; `agents/reviewer.md` `## Code review standards` item 9 gained the placement sentence, which names `CLAUDE.md` and cites `rules/fusion-workbench-conventions.md` `## A project's CLAUDE.md`. Measured by swapping HEAD's copy of that file back in place: the gate resolved 2066/374/11 exactly, so the whole delta is that file. Re-approved 2026-10-20 (package 261020-0917 plan step 2): paths 2062 -> 2066, anchors 373 -> 374, stampBare unmoved; the `agents/policy-curator.md` paragraph under the renamed heading now names two writers of `CLAUDE.md` and cites `rules/fusion-workbench-conventions.md` `## A project's CLAUDE.md`; `agents/orchestrator.md` **Plan** step 6 and the `agents/implementation-planner.md` step template each gained a `CLAUDE.md:` line naming `CLAUDE.md` twice; `skills/curate/SKILL.md` dropped its sole-path phrase and the `CLAUDE.md` in it. Measured by swapping HEAD's copy of each file back in place with the others standing: curator 2065/373, orchestrator 2064/374, planner 2064/374, curate 2067/374, so the deltas are +1/+1, +2/0, +2/0 and -1/0. Re-approved 2026-10-20 (package 261020-0917 plan step 1): paths 2058 -> 2062, anchors 371 -> 373, stampBare unmoved; in `rules/fusion-workbench-conventions.md` `## A project's CLAUDE.md` (citing `$FUSION_PLUGIN_ROOT/rules/context-lean-claude-md.md` `## How to tell "always-on" from "on-demand"`) replaced `## Rule-file provenance`, whose four path citations went; `rules/context-lean-claude-md.md` `### Step 3` gained the destination-by-kind paragraph; the `README-agents.md` "Mechanism docs" bullet now cites the new section. Measured by swapping HEAD's copy of each file back in place with the others standing: conventions 2061/371, context-lean 2061/373, README-agents 2060/372, so the deltas are +1/+1 (plus the README anchor that resolves only against the new heading), +1/0 and +2/+1. Re-approved 2026-10-19 (13.2.0): paths 2061 -> 2058, anchors and stampBare unmoved; in `skills/help/SKILL.md` `### 4. Update` the 13.2.0 paragraph (no citation) replaced the 12.2.3 one, which cited `bin/fusion-write`, `install.sh` and `$FUSION_SRC/docs/upgrading-to-v13.md` (three path citations out). Measured by swapping HEAD's copy of that file back in place: the gate resolved 2061/371/11 exactly, so the whole delta is that file. Re-approved 2026-10-16: paths 2059 -> 2061, anchors and stampBare unmoved; in `skills/migrate/SKILL.md` `## Step 7` the new `ROUTE=stale` line runs `$FUSION_PLUGIN_ROOT/bin/fusion-migrate` set-aside --consent and the Repairs sentence now spells it for `repair --list` again (two path citations in), issue 261015-2223. Measured by swapping HEAD's copy of that file back in place: the gate resolved 2059/371/11 exactly, so the whole delta is that file. Re-approved 2026-10-15: paths 2049 -> 2059, anchors and stampBare unmoved; in `skills/migrate/SKILL.md` `## Step 7` every command now spells `$FUSION_PLUGIN_ROOT/bin/fusion-migrate`, so each runs in a fresh shell: the new `**Survey.**` routing block and nine prose commands, plus `bin/fusion-migrate` twice in `**Report.**` (eleven path citations in), and the "Set `M=`" sentence went (one out). Measured by swapping HEAD's copy of that file back in place: the gate resolved 2049/371/11 exactly, so the whole delta is that file. Re-approved 2026-10-15 (13.1.2): paths 2051 -> 2049, anchors 373 -> 371, stampBare unmoved; in `skills/help/SKILL.md` `### 4. Update` the 13.1.2 paragraph (no citation) replaced the 12.2.2 one, which cited `$FUSION_SRC/agents/orchestrator.md` `## Setup` and `$FUSION_SRC/skills/archive/SKILL.md` `## Process` (two paths and two anchors out). Re-approved 2026-10-15: paths 2050 -> 2051, anchors and stampBare unmoved; in `skills/migrate/SKILL.md` `## Step 6` the yes-branch write and the `bare-record` dry run now spell `$FUSION_PLUGIN_ROOT/bin/fusion-citation-sweep` each, so each runs in a fresh shell (two path citations in), and the `SWEEP=absent` bullet names the sweep in prose (one out). Re-approved 2026-10-14: paths 2051 -> 2050, anchors and stampBare unmoved; in `skills/help/SKILL.md` `### 4. Update` the 13.1.0 help paragraph replaced the 12.2.1 one (two path citations out, one in). Before that, 2026-10-12 (Prior bundle plan step 19, the documentation of 13.1.0): paths 2045 -> 2051, anchors 370 -> 373, stampBare unmoved. ADDED TOKENS ONLY, MEASURED BY SWAPPING `README-agents.md` BACK TO HEAD IN PLACE: with HEAD's copy and every other working-tree change standing the gate resolves 2045/370/11 exactly, so the whole delta is that one file, which gained the `catalog/` row under `## Plugin structure` and `### The Prior module bundle` under `## Releasing`; they cite the three generated prompts under `agents/`, `install.sh`, `catalog/README.md` with its `## Editing a converted prompt` anchor, and `adapters/prior/README.md` with its `### Moving the pin` and `### Conformance against a built bundle` anchors (+3 anchors). No citation was removed. The re-approval before this one, 2026-10-09 (FJ05 plan step 11, the release documentation): paths 2025 -> 2045, anchors 368 -> 370, stampBare unmoved. Every limit in `docs/upgrading-to-v13.md` `## Documented limits` now cites the test or source that shows it, and the two "There is no takeover" sentences, in `README-agents.md` and `docs/working-model.md`, were replaced by the route, each citing `rules/fusion-workbench-conventions.md` `## Work packages` and `agents/orchestrator.md`. The re-approval before this one (FJ05 step 8: paths 2024 -> 2025, anchors 367 -> 368) stands in this line at `29c6c0ff`.
const BASELINE = { paths: 2253, anchors: 382, stampBare: 12 }; // Re-approved 2026-12-23 (review of 261223-0858): paths 2247 -> 2253, anchors 380 -> 382, for the commit rule in `rules/commit-lock.md`, the next-package question, the helper named after setup and migrate, and the rooted conventions path. Re-approved 2026-12-23 (package 261223-0858, plan 261223-0905 step 6): paths 2230 -> 2247, anchors 357 -> 380, stampBare unmoved. The READMEs and `docs/` cite the `rules/orchestrator-*.md` files where they cited deleted headings of `agents/orchestrator.md`, which did not resolve and so were not counted.

// Stated on the assertion, not left to be inferred: a gate that punishes a
// legitimate edit without saying what to do gets routed around, which is the
// whole risk of pinning (issue 260810-2149).
const BASELINE_MESSAGE =
  "the number of references this gate resolved has moved away from the committed " +
  "baseline in BASELINE.\n" +
  "UP: citations were added, or a spelling entered scope. DOWN: citations were " +
  "removed, or — the case the pin exists for — a spelling left scope and stopped " +
  "being checked while the gate stayed green.\n" +
  "If the change is legitimate, RE-APPROVING THE BASELINE IS THE EXPECTED " +
  "RESPONSE: check the received numbers against the edit you made, then write them " +
  "into BASELINE in this file and commit that with the edit. Re-approval is part of " +
  "the change, not a way around the gate — what is not expected is to widen the " +
  "assertion back into a floor.";

function runAll() {
  const byBase = shippedMd();
  const all: Violation[] = [];
  const counts = { paths: 0, anchors: 0, records: 0, stampBare: 0 };
  const none = { violations: [], resolved: 0 };
  for (const f of surface()) {
    const lines = scannedLines(f);
    const a = f.recordsOnly ? none : scanPluginPaths(f.rel, lines);
    const b = f.recordsOnly ? none : scanHeadingAnchors(f.rel, lines, byBase);
    const c = scanRecordCitations(f.rel, lines);
    all.push(...a.violations, ...b.violations, ...c.violations, ...(f.recordsOnly ? [] : scanCommands(f.rel, lines)));
    counts.paths += a.resolved;
    counts.anchors += b.resolved;
    counts.records += c.resolved;
    // the residual of the storeless form: a bare stamp names nothing the scanner can judge
    counts.stampBare += scanCitationTokens(f.rel, lines).filter((h) => h.kind === "stamp-bare" && h.status !== "exempt").length;
  }
  return { all, counts };
}

describe("reference-resolution lint: every reference in the shipped text resolves", () => {
  const { all, counts } = runAll();

  it("passes on the whole surface — no dangling reference of any class", () => {
    expect(
      all,
      `dangling references in shipped text:\n${report(all)}`,
    ).toEqual([]);
  });

  it("resolved exactly the pinned number of references in each plugin class", () => {
    expect({ paths: counts.paths, anchors: counts.anchors, stampBare: counts.stampBare }, BASELINE_MESSAGE).toEqual(BASELINE);
  });

  it("degrades loudly, not silently, when the workbench is absent", () => {
    // In THIS repo the workbench must exist — the class-(c) half of the gate
    // is only meaningful against it, and a missing workbench here means setup
    // was never run, not that there is nothing to check.
    expect(
      WORKBENCH_PRESENT,
      "fusion-workbench/.fusion-setup not found — run /fusion:setup; class (c) ran syntax-only",
    ).toBe(true);
  });

  it("no shipped line places a record under a $SCAN_* key: it is fusion's own, not the consumer's", () => {
    // A stamp and a `$SCAN_` key on one prose line tells a consuming agent to
    // open, in ITS workbench, a record that exists only in fusion's (decision
    // `260828-0904_*_are-shipped-record-citations-provenance-or-pointers-for-a-consuming-agent.md`).
    const found: string[] = [];
    for (const f of surface()) {
      const lines = scannedLines(f);
      const fenced = fencedContentLines(lines);
      lines.forEach((l, i) => {
        if (fenced[i] || !l.text.includes("$SCAN_")) return;
        const m = l.text.match(/[0-9]{6}-[0-9]{4}(?:_[a-z*]_[^`\s]*)?/);
        if (!m) return;
        const storeless = m[0].replace(/^([0-9]{6}-[0-9]{4})_[a-z]_/, "$1_*_");
        found.push(`${f.rel}:${l.line}  write "fusion's own record \`${storeless}\`" and drop the $SCAN_ key`);
      });
    }
    expect(found, "a record stamp shares a line with a $SCAN_ key:\n" + found.join("\n")).toEqual([]);
  });

  it("every RETIRED_COMMANDS entry is retired: none names a skills/ directory", () => {
    const live = Object.keys(RETIRED_COMMANDS).filter((n) => existsSync(join(pluginRoot, "skills", n, "SKILL.md")));
    expect(live, `${live.join(", ")} exists under skills/, so its entry would swallow a live pointer; drop it`).toEqual([]);
  });

  it("every RETIRED_COMMANDS entry is still cited as /fusion:<name> on this class's lines — no dead weight", () => {
    const dead = Object.keys(RETIRED_COMMANDS).filter((n) => !surface().some((f) => !f.recordsOnly && scannedLines(f).some(({ text }) => [...text.matchAll(COMMAND_RE)].some((m) => m[1] === n))));
    expect(dead, `${dead.join(", ")} is exempted but no longer cited anywhere — drop the entry`).toEqual([]);
  });
});

describe("reference-resolution lint: class (a) behaviour", () => {
  const L = (text: string) => [{ line: 1, text }];

  it("catches a dangling rule-file path with an actionable message", () => {
    const { violations } = scanPluginPaths("fixture.md", L("see `rules/does-not-exist.md` for details"));
    expect(violations.length).toBe(1);
    expect(violations[0].token).toBe("rules/does-not-exist.md");
    expect(report(violations)).toContain("fixture.md:1");
    expect(report(violations)).toContain("does not exist");
  });

  it("resolves an existing path, a $FUSION_PLUGIN_ROOT-rooted path, and skips placeholders", () => {
    const { violations, resolved } = scanPluginPaths(
      "fixture.md",
      L('read `rules/user-facing-output.md`, run "$FUSION_PLUGIN_ROOT/bin/fusion-rules", see skills/<name>/SKILL.md and agents/*.md'),
    );
    expect(violations).toEqual([]);
    expect(resolved).toBe(2);
  });

  it("catches a dangling $FUSION_PLUGIN_ROOT-rooted path", () => {
    const { violations } = scanPluginPaths("fixture.md", L('"$FUSION_PLUGIN_ROOT/bin/no-such-helper"'));
    expect(violations.length).toBe(1);
    expect(violations[0].token).toBe("bin/no-such-helper");
  });

  it("reads the bare lib/… import spelling as a hook module, both ways", () => {
    // Issue 260812-1407: this spelling resolved nothing and reported nothing.
    const ok = scanPluginPaths("fixture.md", L("the loader is `lib/config.ts`"));
    expect(ok.violations).toEqual([]);
    expect(ok.resolved).toBe(1);
    const bad = scanPluginPaths("fixture.md", L("the loader is `lib/no-such-module.ts`"));
    expect(bad.violations.length).toBe(1);
    expect(bad.violations[0].token).toBe("lib/no-such-module.ts");
  });

  it("resolves a $FUSION_SRC-rooted path and catches a dangling one", () => {
    // The eight sites of issue 260810-2029 are spelled this way. Before
    // FUSION_SRC was classified, both halves of this test scored zero.
    const ok = scanPluginPaths("fixture.md", L('read "$FUSION_SRC/agents/orchestrator.md" first'));
    expect(ok.violations).toEqual([]);
    expect(ok.resolved).toBe(1);
    const bad = scanPluginPaths("fixture.md", L('read "$FUSION_SRC/agents/no-such-agent.md"'));
    expect(bad.violations.length).toBe(1);
    expect(bad.violations[0].token).toBe("agents/no-such-agent.md");
  });

  it("fails on a plugin path behind an unrecognised root variable, instead of skipping it", () => {
    // The shrinkage shape itself: a citation whose target does NOT exist, which
    // the two-name predecessor accepted in silence because it could not match
    // the variable at all.
    const { violations, resolved } = scanPluginPaths(
      "fixture.md",
      L('read "$SOME_NEW_ROOT/bin/no-such-helper" at Setup'),
    );
    expect(resolved).toBe(0);
    expect(violations.length).toBe(1);
    expect(violations[0].token).toBe("$SOME_NEW_ROOT/bin/no-such-helper");
    expect(violations[0].problem).toContain("not a root variable this gate classifies");
    // both remedies, so the fix is never guessed
    expect(violations[0].fix).toContain("ROOT_VARS");
    expect(violations[0].fix).toContain("true");
    expect(violations[0].fix).toContain("reason string");
  });

  it("fails on an unrecognised root even when its target does exist", () => {
    const { violations } = scanPluginPaths("fixture.md", L('"$SOME_NEW_ROOT/agents/orchestrator.md"'));
    expect(violations.length).toBe(1);
    expect(violations[0].token).toBe("$SOME_NEW_ROOT/agents/orchestrator.md");
  });

  it("leaves a fusion-paths resolver key alone: its remainder is a workbench path, not a plugin one", () => {
    const { violations, resolved } = scanPluginPaths(
      "fixture.md",
      L("file it at `$OUT_ISSUE/260810-2029_o_slug.md`, serve `$WORKBENCH/monitor`, scan `$SCAN_PLANS/`"),
    );
    expect(violations).toEqual([]);
    expect(resolved).toBe(0);
  });

  it("skips a variable declared as naming something other than the plugin tree", () => {
    // The reason-string arm of ROOT_VARS. The shipped table has no inhabitant
    // for it since STASH_DIR left, so the entry is declared here — the fixture
    // line was always synthetic, and the table now is too (issue 260815-1251).
    // Without the skip, `$STASH_DIR/rules/x.md` would be read as a plugin path
    // and reported as dangling.
    const rootVars = { ...ROOT_VARS, STASH_DIR: "the workbench's stash store, not the plugin tree" };
    const { violations, resolved } = scanPluginPaths(
      "fixture.md",
      L("restore from `$STASH_DIR/rules/does-not-exist.md`"),
      rootVars,
    );
    expect(violations).toEqual([]);
    expect(resolved).toBe(0);
    // and the same token under an UNdeclared variable is still a violation, so
    // the skip is the declaration's doing and not the shape's
    const undeclared = scanPluginPaths("fixture.md", L("restore from `$STASH_DIR/rules/does-not-exist.md`"));
    expect(undeclared.violations.length).toBe(1);
  });

  it("every non-plugin ROOT_VARS entry is load-bearing: each still shadows a plugin-shaped path", () => {
    // The falsifier for the skip half, mirroring the EXAMPLE_PATHS guards: an
    // entry that no longer shadows anything is an exemption that can only
    // swallow a future reference, so it must be dropped rather than kept.
    const declared = Object.entries(ROOT_VARS)
      .filter(([, v]) => typeof v === "string")
      .map(([k]) => k);
    const dead = declared.filter((v) => {
      const re = new RegExp("\\$\\{?" + v + "\\}?\\/([A-Za-z0-9][A-Za-z0-9._\\/-]*[A-Za-z0-9])", "g");
      return !surface().some(
        (f) =>
          !f.recordsOnly &&
          scannedLines(f).some(({ text }) => {
            re.lastIndex = 0;
            let m: RegExpExecArray | null;
            while ((m = re.exec(text)) !== null) if (PLUGIN_SHAPE_RE.test(m[1])) return true;
            return false;
          }),
      );
    });
    expect(
      dead,
      `${dead.join(", ")} is declared in ROOT_VARS as naming something other than the ` +
        `plugin tree, but no plugin-shaped path sits behind it anywhere in the surface — ` +
        `the entry shadows nothing and can only swallow a future citation; drop it`,
    ).toEqual([]);
  });

  it("does not read a ./rules/ spelling as a plugin path", () => {
    const { violations, resolved } = scanPluginPaths(
      "fixture.md",
      L("the project ships `./rules/my-coding-style.md` and `./rules/context-manifest.yaml`"),
    );
    expect(violations).toEqual([]);
    expect(resolved).toBe(0);
  });

  it("every EXAMPLE_PATHS entry is fabricated: none exists in the tree", () => {
    const real = Object.keys(EXAMPLE_PATHS).filter((p) =>
      existsSync(join(pluginRoot, resolveToken(p))),
    );
    expect(
      real,
      `${real.join(", ")} exists in the tree, so its exemption would swallow a real ` +
        `reference — remove the entry (and rename the real file's fabricated twin in the docs)`,
    ).toEqual([]);
  });

  it("every EXAMPLE_PATHS entry is still referenced somewhere — no dead weight", () => {
    const corpus = surface()
      .map((f) => readFileSync(f.abs, "utf-8"))
      .join("\n");
    const dead = Object.keys(EXAMPLE_PATHS).filter((p) => !corpus.includes(p));
    expect(
      dead,
      `${dead.join(", ")} is exempted but no longer cited anywhere — drop the entry`,
    ).toEqual([]);
  });
});

describe("reference-resolution lint: class (b) behaviour", () => {
  const byBase = shippedMd();
  const L = (text: string) => [{ line: 1, text }];

  it("resolves an exact heading and a prefix-cited heading", () => {
    const { violations, resolved } = scanHeadingAnchors(
      "fixture.md",
      L(
        "see `rules/user-facing-output.md` `## Effort estimates` and " +
          "`rules/fusion-workbench-conventions.md` `## Path Resolution`",
      ),
      byBase,
    );
    expect(violations).toEqual([]);
    expect(resolved).toBe(2); // the second is a prefix of '## Path Resolution (Pfadauflösung)'
  });

  it("resolves a bare unique basename against the shipped surface", () => {
    const { violations, resolved } = scanHeadingAnchors(
      "fixture.md",
      L("(full table in `fusion-workbench-conventions.md` `## Path Resolution` → Exit codes)"),
      byBase,
    );
    expect(violations).toEqual([]);
    expect(resolved).toBe(1);
  });

  it("catches a heading that does not exist in the cited file", () => {
    const { violations } = scanHeadingAnchors(
      "fixture.md",
      L("see `rules/user-facing-output.md` `## No Such Section`"),
      byBase,
    );
    expect(violations.length).toBe(1);
    expect(violations[0].problem).toContain("No Such Section");
    expect(report(violations)).toContain("prefix match");
  });

  it("skips a runtime artifact whose headings are not shipped", () => {
    const { violations, resolved } = scanHeadingAnchors(
      "fixture.md",
      L("update `orchestrator-live.md` `## Current` in place"),
      byBase,
    );
    expect(violations).toEqual([]);
    expect(resolved).toBe(0);
  });

  it("reads a .ts or bin/ file's header-comment headings, chained ones included; a dead one fails (issue 261002-0926)", () => {
    const ok = scanHeadingAnchors("fixture.md", L("`hooks/order.ts` `## The TSV format`, `## The JSON format` and `## The Markdown format`; `bin/fusion-cadence-anchor` `## Exit codes`"), byBase);
    expect([ok.violations, ok.resolved]).toEqual([[], 4]);
    const bad = scanHeadingAnchors("fixture.md", L("`hooks/order.ts` `## The TSV format` and `## The YAML format`"), byBase);
    expect([bad.violations.map((v) => v.token), bad.resolved]).toEqual([["`hooks/order.ts` `## The YAML format`"], 1]);
  });
});

describe.runIf(WORKBENCH_PRESENT)("reference-resolution lint: class (c) behaviour", () => {
  const L = (text: string) => [{ line: 1, text }];

  // A real record with a marker, picked from the live workbench so the
  // fixtures cannot rot when records move: whatever exists now is cited.
  const sample = workbenchIndex().find((e) => /^[0-9]{6}-[0-9]{4}_[a-z]_.+\.md$/.test(e.base));
  const stampSlug = sample!.base; // e.g. 260806-0015_*_zitierform-….md
  const marker = stampSlug.match(/_([a-z])_/)![1];
  const otherMarker = marker === "z" ? "y" : String.fromCharCode(marker.charCodeAt(0) + 1);
  const wildcard = stampSlug.replace(/_[a-z]_/, "_*_");
  const staleCited = stampSlug.replace(/_[a-z]_/, `_${otherMarker}_`);

  it("resolves the wildcard form against any current marker", () => {
    const { violations, resolved } = scanRecordCitations("fixture.md", L(`see \`${wildcard}\``));
    expect(violations).toEqual([]);
    expect(resolved).toBe(1);
  });

  it("flags an exact-marker citation whose record moved on, naming the wildcard fix", () => {
    const { violations } = scanRecordCitations("fixture.md", L(`see \`${staleCited}\``));
    expect(violations.length).toBe(1);
    expect(violations[0].problem).toContain("stale marker");
    expect(violations[0].fix).toContain("_*_");
    expect(violations[0].fix).not.toMatch(/\d{6}-\d{4}/); // reaches a consuming session; see CitationHit.fix
  });

  it("flags a citation matching no record at all, pointing at the 260805-0709 rule", () => {
    const { violations } = scanRecordCitations(
      "fixture.md",
      L("see decision `990101-0101_a_never-existed.md`"),
    );
    expect(violations.length).toBe(1);
    expect(violations[0].fix).toContain("260805-0709");
  });

  it("resolves a truncated (ellipsis) citation by prefix", () => {
    const truncated = stampSlug.slice(0, 20) + "…";
    const { violations, resolved } = scanRecordCitations("fixture.md", L(`(\`${truncated}\`)`));
    expect(violations).toEqual([]);
    expect(resolved).toBe(1);
  });

  it("reports a store-prefixed token in each of its three shapes, spelling the storeless fix", () => {
    const anyCircle = [...circleDirs().keys()][0];
    const { violations } = scanRecordCitations("fixture.md", [
      { line: 1, text: `see \`shared/issues/${stampSlug}\`` },
      { line: 2, text: `the work-packages/${anyCircle}/_t_circle.md record` },
      { line: 3, text: `Provenance: work-packages/${anyCircle}` },
    ]);
    expect(violations.map((v) => [v.line, v.problem.includes("store segment"), v.fix])).toEqual([
      [1, true, `cite the storeless form '${wildcard}'`],
      [2, true, `cite the storeless form '${anyCircle}'`],
      [3, true, `cite the storeless form '${anyCircle}'`],
    ]);
  });

  it("resolves a bare-record whose only copy sits under archive/ with no path arithmetic", () => {
    const archived = workbenchIndex().find(
      (e) => e.relDir.startsWith("archive/") && /^[0-9]{6}-[0-9]{4}_[a-z]_.+\.md$/.test(e.base),
    );
    if (!archived) return; // a workbench whose sweeps were all cleaned has nothing to assert on
    const hits = scanCitationTokens("fixture.md", L(`see \`${archived.base.replace(/_[a-z]_/, "_*_")}\``));
    expect(hits.map((h) => [h.kind, h.status, h.matches])).toEqual([
      ["bare-record", "resolved", [`${archived.relDir}/${archived.base}`]],
    ]);
  });

  it("a stamp-name ending in .md matches the basename exactly; without it, by prefix", () => {
    const plain = workbenchIndex().find((e) => /^[0-9]{6}-[0-9]{4}-[a-z0-9]+-[a-z0-9-]+\.md$/.test(e.base))!;
    const exact = scanCitationTokens("fixture.md", L(`the ${plain.base} log`));
    expect(exact.map((h) => [h.kind, h.status, h.matches])).toEqual([
      ["stamp-name", "resolved", [`${plain.relDir}/${plain.base}`]],
    ]);
    const short = plain.base.slice(0, -3).split("-").slice(0, 3).join("-"); // stamp plus one slug word
    expect(scanCitationTokens("fixture.md", L(`the ${short}.md log`))[0].status).toBe("dangling");
    expect(scanCitationTokens("fixture.md", L(`the ${short} log`))[0].status).not.toBe("dangling");
  });

  it("the e.g. exemption is clause-bounded: a dead citation after the e.g.'s clause closed still fires", () => {
    // The false-negative shape of issue 260806-1031: the `e.g.` opens and
    // closes an unrelated parenthesis; the dead citation sits in a later
    // clause of the same line and must be resolved, not exempted.
    const { violations } = scanRecordCitations(
      "fixture.md",
      L("the default (e.g. `en`) is set per decision `990101-0101_o_never-existed.md`"),
    );
    expect(violations.length).toBe(1);
    expect(violations[0].token).toContain("990101-0101");
  });

  it("skips announced illustrations, blockquotes, and fabricated names", () => {
    const { violations, resolved } = scanRecordCitations("fixture.md", [
      { line: 1, text: "cite paths (e.g. decision `990101-0101_o_token-format.md`)" },
      { line: 2, text: "> Full log: `fusion-workbench/history/990101-0101-orchestrator-session.md`" },
      { line: 3, text: "the plan lands at `circles/990101-0101-umbau/planning/990101-0101_p_plan-foo.md`" },
    ]);
    expect(violations).toEqual([]);
    expect(resolved).toBe(0);
  });

  it("every RECORD_EXAMPLE_FILES exemption is load-bearing: each file still carries fabricated citations", () => {
    for (const rel of Object.keys(RECORD_EXAMPLE_FILES)) {
      const lines = readFileSync(join(pluginRoot, rel), "utf-8")
        .split("\n")
        .map((text, i) => ({ line: i + 1, text }));
      // Scanned WITHOUT the file-level exemption, the worked examples would fire.
      const wouldFire = scanRecordCitations("not-the-exempt-name.md", lines);
      expect(
        wouldFire.violations.length,
        `${rel} is exempt because it cites fabricated records; it no longer carries any, ` +
          `so the exemption is dead weight — drop it from RECORD_EXAMPLE_FILES`,
      ).toBeGreaterThan(0);
      // And WITH its real name, the exemption silences them.
      expect(scanRecordCitations(rel, lines).violations).toEqual([]);
    }
  });

  it("a footer-template illustration does not fire, while the same citation in plain prose does", () => {
    const cited = "Append `Answered: work-packages/990101-0101-shape/analyses/990101-0102-D04-arch.md §4.3 — Shape C`.";
    expect(scanRecordCitations("fixture.md", L(cited)).violations).toEqual([]);
    const prose = "see work-packages/990101-0101-shape/analyses/990101-0102-D04-arch.md for the answer";
    expect(scanRecordCitations("fixture.md", L(prose)).violations.length).toBeGreaterThan(0);
  });
});

describe.runIf(WORKBENCH_PRESENT)("citation scan: the measuring view and the gate view are one parser", () => {
  const L = (text: string) => [{ line: 1, text }];

  // The extraction gave the class-(c) parser a second caller, and the risk it
  // introduces is one-directional: a token class added for the MEASUREMENT
  // reaching the GATE would fail the suite on prose the gate never judged. The
  // cases below pin the boundary from each side.
  //
  // The boundary MOVED on 2026-08-20. `stamp-name` used to sit on the
  // measurement side and now sits on the gate's, under decision
  // `circles/260819-1645-four-constraints-on-deep-change/decisions/260819-2016_*_does-the-citation-gate-judge-the-stamp-name-class-which-scanrecordcitations-does-not-read.md`
  // (option 2). `stamp-bare` is what is left on the measurement side, and it is
  // the residual by argument rather than by accident: the question it fails is
  // "which of these is meant", not "does this exist".

  it("a store-prefixless bare stamp is a scan token and is invisible to the gate", () => {
    const line = L("the 260812-1720 plan, and the 990101-0101 stamp that names nothing");
    expect(scanRecordCitations("fixture.md", line)).toEqual({ violations: [], resolved: 0 });
    const hits = scanCitationTokens("fixture.md", line);
    expect(hits.map((h) => h.kind)).toEqual(["stamp-bare", "stamp-bare"]);
    // the first names a real minute — how many artifacts share it is what the
    // corpus decides, and the point here is only that the gate never sees it
    expect(hits[1].status).toBe("dangling");
  });

  it("a stamp carrying a name resolves in the scan and now reaches the gate too", () => {
    const anyCircle = [...circleDirs().keys()][0];
    const line = L(`the ${anyCircle} Circle answered it`);
    expect(scanCitationTokens("fixture.md", line).map((h) => [h.kind, h.status])).toEqual([
      ["stamp-name", "resolved"],
    ]);
    expect(scanRecordCitations("fixture.md", line)).toEqual({ violations: [], resolved: 1 });
  });

  it("a stamp carrying a name that names nothing is a violation, not a measurement", () => {
    const line = L("the 990101-0101-no-such-thing log said so");
    const { violations } = scanRecordCitations("fixture.md", line);
    expect(violations.map((v) => v.token)).toEqual(["990101-0101-no-such-thing"]);
  });

  // Deliberately a literal restatement of the helper's own GATE_KINDS rather
  // than an import: the point of the token-for-token case below is that the two
  // views agree about WHICH kinds the gate reads, and walking with the imported
  // constant would make them agree by construction. Five since the `stamp-name`
  // widening; `stamp-bare` is the one kind outside.
  const GATE: CitationKind[] = [
    "record",
    "bare-record",
    "package-record",
    "package-dir",
    "stamp-name",
  ];

  it("the literal the case below walks with is still the gate's own GATE_KINDS", () => {
    // The copy above is independent, not unchecked. It was stale for two steps
    // — it had never learned `circle-record` — and passed anyway, because the
    // shipped surface carries no token of that kind outside one exempt file, so
    // the corpus cannot report a kind it never meets (issue
    // `circles/260819-1645-four-constraints-on-deep-change/issues/260820-0805_*_the-token-for-token-case-restates-gate-kinds-as-a-literal-and-nothing-catches-the-next-drift.md`).
    // This is the one question the corpus cannot answer and only the two lists
    // can: they still name the same kinds. The walk stays literal.
    expect(
      [...GATE].sort(),
      "the gate's kind list moved and this file's copy did not (or the reverse). " +
        "Bring the literal above into line with GATE_KINDS in " +
        "hooks/lib/__tests__/helpers/citation-scan.ts, and re-approve the pinned counts " +
        "in this file if the gate's scope widened.",
    ).toEqual([...GATE_KINDS].sort());
  });

  it("over the whole shipped surface, the gate's verdict is the scan's, token for token", () => {
    let gateResolved = 0;
    let gateViolations = 0;
    let scanResolved = 0;
    let scanFailed = 0;
    for (const f of surface()) {
      const lines = scannedLines(f);
      const g = scanRecordCitations(f.rel, lines);
      gateResolved += g.resolved;
      gateViolations += g.violations.length;
      for (const h of scanCitationTokens(f.rel, lines)) {
        if (!GATE.includes(h.kind)) continue;
        if (h.status === "resolved" || h.status === "ambiguous") scanResolved++;
        else if (h.status !== "exempt" && h.status !== "unresolved-no-workbench") scanFailed++;
      }
    }
    expect([scanResolved, scanFailed]).toEqual([gateResolved, gateViolations]);
    expect(gateResolved, "not vacuous — the surface still carries record citations").toBeGreaterThan(10);
  });

  it("the three baseline lists and the unjudged bucket cover every token exactly once", () => {
    // What the baseline is stated in must be MECE over the tokens
    // (rules/critical-stance.md §4), or a count moves between lists unnoticed.
    const hits = surface().flatMap((f) => scanCitationTokens(f.rel, scannedLines(f)));
    const p = partition(hits);
    const all = [...p.resolved, ...p.dangling, ...p.undecidable, ...p.exempt];
    expect(all.length).toBe(hits.length);
    expect(new Set(all).size).toBe(hits.length);
  });
});
