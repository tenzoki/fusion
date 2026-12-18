/**
 * The strings fusion's intermediate-file location is made of, and the one
 * merge that grants it in a Claude Code settings file.
 *
 * `bin/fusion-tmp` owns the location and its grants; this module owns what the
 * helper and the hooks must agree on: the base name under `$HOME`, the four
 * system temp prefixes, the two grant entries and the four deny entries. Why
 * the location is `~/.fusion-tmp/<checkout-id>` and not a project or system
 * temp directory is argued in the helper's header, and is not restated here.
 *
 * It also owns the one boundary for a literal system temp path
 * (`systemTempTokens`), which the shipped-text lint gates with and the
 * tracker's job 0d reads `Bash` commands with, and the session-start line
 * (`tempRootLine`), and job 0d's throttle record (`untoldMentions`,
 * `recordToldMentions`). Both only report; nothing here blocks. Neither speaks on
 * Prior (`runsOnPrior`), whose rule for scratch is `/tmp` and whose runs start
 * no launcher.
 *
 * ## The merge only adds
 *
 * `mergeSettings` adds each missing string to `permissions.allow`,
 * `permissions.additionalDirectories` and, when asked, `permissions.deny`.
 * It touches no other key and removes nothing, because Claude Code saves the
 * user's "don't ask again" approvals into the same file: an overwrite would
 * lose them. A file that does not parse, or parses to something that is not a
 * settings object, is refused rather than repaired, so its bytes stay as they
 * were.
 *
 * ## The compiled entry
 *
 * The helper calls this file as `hooks/dist/lib/temp-paths.js`, the way
 * `bin/fusion-write` calls `hooks/dist/write.js`:
 *
 *   node temp-paths.js <settings path> <id> <deny yes|no> [--dry-run]
 *     added=<n>            entries written (would be written, with --dry-run)
 *     grants_missing=<n>   of the two grant entries, before the merge
 *     deny_missing=<n>     of the four deny entries, before the merge
 *   node temp-paths.js --sandbox <settings path>...
 *     sandbox=yes|no       whether any readable file sets sandbox.enabled true
 *
 * Exit 0, 2 on usage, 4 when the settings file does not parse (nothing is
 * written). An absent or empty file reads as `{}`. A file is written only
 * when `added` is not zero, through a sibling temporary file and a rename.
 */

import { mkdirSync, readFileSync, realpathSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadGuardState, saveGuardState } from "./guard-state-file.js";

/** The directory under `$HOME` that holds one directory per checkout. */
export const FUSION_TMP_BASE = ".fusion-tmp";

/** The system temp directories a reboot or the OS cleaner empties. */
export const SYSTEM_TEMP_PREFIXES = ["/tmp", "/private/tmp", "/var/folders", "/private/var/folders"] as const;

/** Claude Code's absolute-path form is `//path`, so each prefix gains one slash. */
export const DENY_ENTRIES: readonly string[] = SYSTEM_TEMP_PREFIXES.map((p) => `Edit(/${p}/**)`);

/**
 * Where Prior mounts the bundle in a run's container: `HelperRoot` in
 * `Prior: internal/supervisor/exec.go`, line 51 at `PRIOR_PIN`.
 */
const PRIOR_HELPER_ROOT = "/opt/fusion";

/**
 * True when this process is a command Prior started. Prior sets both plugin
 * roots to its mount after every other layer, so neither the run's environment
 * nor a hook's export can move them (`commandEnvironment`,
 * `Prior: internal/supervisor/exec.go`, lines 478 and 479 at `PRIOR_PIN`). No
 * fusion install path is `/opt/fusion`; a Claude Code user who loads the plugin
 * from there by hand is read as Prior, loses the two temp advisories and reads
 * Prior's message path in `stagingSentence`.
 */
export function runsOnPrior(env: NodeJS.ProcessEnv): boolean {
  return env.FUSION_PLUGIN_ROOT === PRIOR_HELPER_ROOT && env.CLAUDE_PLUGIN_ROOT === PRIOR_HELPER_ROOT;
}

/**
 * A literal system temp path in a line of text. The boundary is the one
 * `__tests__/temp-path-lint.test.ts` states and gates the shipped text with:
 * no letter, digit, `_`, `.`, `~`, `/`, `>`, `}` or `)` before it, so
 * `<root>/tmp`, `${…}/tmp`, `$(…)/tmp` and `.fusion-tmp` never match, and no
 * name character after the prefix, so `/tmpfoo` does not either.
 */
const TEMP_PATH = new RegExp(
  `(?<![A-Za-z0-9_.~/>})])(?:${[...SYSTEM_TEMP_PREFIXES].sort((a, b) => b.length - a.length).join("|")})(?![A-Za-z0-9_-])(?:/[^\\s\`'"]*)?`,
  "g",
);

/** Every literal system temp path a line names, trailing punctuation dropped. */
export function systemTempTokens(line: string): string[] {
  return [...line.matchAll(TEMP_PATH)].map((m) => m[0].replace(/[.,;:)]+$/, ""));
}

export interface GrantEntries {
  /** For `permissions.allow`: default mode stops prompting for writes there. */
  allow: string;
  /** For `permissions.additionalDirectories`: `acceptEdits` and the sandbox. */
  directory: string;
}

export function grantEntries(id: string): GrantEntries {
  return { allow: `Edit(~/${FUSION_TMP_BASE}/${id}/**)`, directory: `~/${FUSION_TMP_BASE}/${id}` };
}

export class UnparseableSettings extends Error {}

export interface MergeResult {
  /** The settings object after the merge; the input object is not mutated. */
  settings: Record<string, unknown>;
  added: number;
  grantsMissing: number;
  denyMissing: number;
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Parse a settings file's text. Empty text is `{}`; anything not an object throws. */
export function parseSettings(text: string): Record<string, unknown> {
  if (text.trim() === "") return {};
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    throw new UnparseableSettings(`not JSON: ${(e as Error).message}`);
  }
  if (!isObject(parsed)) throw new UnparseableSettings("the top level is not an object");
  return parsed;
}

/**
 * Add the grant entries, and the deny entries when `deny` is set, to the
 * three `permissions` lists. A `permissions` that is not an object, or a list
 * that is not an array of strings, is refused: guessing a repair would be a
 * write the user did not ask for.
 */
export function mergeSettings(
  settings: Record<string, unknown>,
  opts: { grant: GrantEntries; deny: boolean },
): MergeResult {
  const out: Record<string, unknown> = { ...settings };
  const perms = out.permissions === undefined ? {} : out.permissions;
  if (!isObject(perms)) throw new UnparseableSettings("`permissions` is not an object");
  const nextPerms: Record<string, unknown> = { ...perms };

  const list = (key: string): string[] => {
    const v = nextPerms[key];
    if (v === undefined) return [];
    if (!Array.isArray(v) || !v.every((x) => typeof x === "string")) {
      throw new UnparseableSettings(`\`permissions.${key}\` is not a list of strings`);
    }
    return [...v];
  };
  const missing = (key: string, wanted: readonly string[]): string[] => {
    const have = new Set(list(key));
    return wanted.filter((w) => !have.has(w));
  };

  const allowMissing = missing("allow", [opts.grant.allow]);
  const dirMissing = missing("additionalDirectories", [opts.grant.directory]);
  const denyMissing = missing("deny", DENY_ENTRIES);

  let added = 0;
  const extend = (key: string, entries: string[]): void => {
    if (entries.length === 0) return;
    nextPerms[key] = [...list(key), ...entries];
    added += entries.length;
  };
  extend("allow", allowMissing);
  extend("additionalDirectories", dirMissing);
  if (opts.deny) extend("deny", denyMissing);

  if (added > 0) out.permissions = nextPerms;
  return { settings: out, added, grantsMissing: allowMissing.length + dirMissing.length, denyMissing: denyMissing.length };
}

function readText(path: string): string {
  try {
    return readFileSync(path, "utf-8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return "";
    throw e;
  }
}

/** Merge into the file at `path`; writes only when something was added. */
export function mergeSettingsFile(path: string, id: string, deny: boolean, dryRun: boolean): MergeResult {
  const result = mergeSettings(parseSettings(readText(path)), { grant: grantEntries(id), deny });
  if (result.added > 0 && !dryRun) {
    mkdirSync(dirname(path), { recursive: true });
    const staging = `${path}.fusion-tmp-${process.pid}`;
    writeFileSync(staging, JSON.stringify(result.settings, null, 2) + "\n");
    renameSync(staging, path);
  }
  return result;
}

/** True when any of the files parses and sets `sandbox.enabled: true`. Unreadable files are skipped. */
export function sandboxEnabled(paths: string[]): boolean {
  return paths.some((p) => {
    try {
      const s = parseSettings(readText(p));
      return isObject(s.sandbox) && s.sandbox.enabled === true;
    } catch {
      return false;
    }
  });
}

/**
 * `/private/tmp/x` and `/tmp/x` name one file on macOS, so a token and a root
 * are compared with the `/private` spelling folded away.
 */
function folded(p: string): string {
  return p.replace(/^\/private(?=\/(?:tmp|var)(?:\/|$))/, "");
}

function realOrSelf(p: string): string {
  try {
    return realpathSync(p);
  } catch {
    return resolve(p);
  }
}

/** A `mktemp` call with its words up to the next shell separator. */
const MKTEMP = /(?<![A-Za-z0-9_./-])mktemp(?![A-Za-z0-9_.-])([^;&|)`\n]*)/g;

/**
 * True when a `mktemp` call names no place: no template operand and no `-p` or
 * `--tmpdir`. With no template BSD `mktemp` (macOS) ignores `TMPDIR`, so the
 * file lands in the system temp directory whatever the launcher exported; GNU
 * `mktemp` honours `TMPDIR`. Which of the two applies is `bareMktempLeaves`'s.
 */
function bareMktemp(args: string): boolean {
  const words = args.trim().split(/\s+/).filter((w) => w !== "");
  for (let i = 0; i < words.length; i++) {
    const w = words[i].replace(/^["']|["']$/g, "");
    if (w === "-p" || w.startsWith("--tmpdir") || /^-[A-Za-z]*p/.test(w)) return false;
    if (w === "-t" || w === "--suffix") i++;
    else if (!w.startsWith("-")) return false;
  }
  return true;
}

/** True when `p`, as spelled or resolved, is one of `bases` or lies under one. */
function under(p: string, bases: string[]): boolean {
  return [p, realOrSelf(p)].map(folded).some((q) => bases.some((b) => q === b || q.startsWith(b + "/")));
}

/**
 * Whether a bare `mktemp` leaves `~/.fusion-tmp`: always on darwin (BSD), and
 * elsewhere (GNU) unless `TMPDIR` resolves under `~/.fusion-tmp`. A platform,
 * `HOME` or `TMPDIR` not given counts as leaving. The `TMPDIR` is the hook's,
 * so under a sandbox, which replaces Bash's, a GNU `mktemp` that does leave
 * goes unreported: the advisory's named residual.
 */
function bareMktempLeaves(home?: string, platform?: string, tmpdir?: string): boolean {
  if (platform === undefined || platform === "darwin" || !home || !tmpdir) return true;
  const base = join(home, FUSION_TMP_BASE);
  return !under(tmpdir, [base, realOrSelf(base)].map(folded));
}

/**
 * What a `Bash` command's text names in the system temp directories: each
 * literal path at the lint's boundary, and each bare `mktemp` where
 * `bareMktempLeaves`. A path under the project root or under `~/.fusion-tmp`,
 * either as spelled or resolved, is dropped: a project or a scratch `HOME` can
 * itself lie under `/var/folders`. The text is read for what it names, never
 * for what it will do.
 */
export function systemTempMentions(command: string, root: string, home?: string, platform?: string, tmpdir?: string): string[] {
  const bases = [root, realOrSelf(root)];
  if (home) bases.push(join(home, FUSION_TMP_BASE), realOrSelf(join(home, FUSION_TMP_BASE)));
  const spared = bases.map(folded);
  const paths = systemTempTokens(command).filter(
    (t) => !spared.some((b) => folded(t) === b || folded(t).startsWith(b + "/")),
  );
  const leaves = bareMktempLeaves(home, platform, tmpdir);
  const bare = [...command.matchAll(MKTEMP)].filter((m) => leaves && bareMktemp(m[1])).map((m) => `mktemp${m[1]}`.trim());
  return [...new Set([...paths, ...bare])];
}

/**
 * The throttle record of job 0d, on the `lib/guard-state-file.ts` seam:
 * `{"sessions": {"<session_id>": ["<mention>", …]}}`, a mention being a string
 * `systemTempMentions` returns. Ruled by decision
 * `261214-2148-does-the-system-temp-deny-stay-and-does-the-temp-advisory-repeat.md`,
 * option 2: each mention is named once per session. Child runs are expected to
 * share the session's identifier (inference, not measured), so a mention named
 * to the orchestrator is not named again to its children.
 */
const MENTIONS_FILE = "temp-mentions.json";

/**
 * Sessions kept, the most recently told last. Bounds the file, and is more than
 * one so that two parallel sessions do not erase each other's entry.
 */
const SESSIONS_KEPT = 8;

interface MentionsState {
  sessions: Record<string, string[]>;
}

/** Total: anything malformed is dropped, at the level it is malformed. */
function coerceMentions(value: unknown): MentionsState {
  const sessions: Record<string, string[]> = {};
  if (isObject(value) && isObject(value.sessions)) {
    for (const [id, list] of Object.entries(value.sessions)) {
      if (Array.isArray(list)) sessions[id] = list.filter((m): m is string => typeof m === "string");
    }
  }
  return { sessions };
}

/** The mentions this session has not been told of yet, in their order. */
export function untoldMentions(root: string, session: string, mentions: string[]): string[] {
  const told = new Set(loadGuardState(MENTIONS_FILE, coerceMentions, root).sessions[session] ?? []);
  return mentions.filter((m) => !told.has(m));
}

/** Record `mentions` as told to `session`, which becomes the most recent. */
export function recordToldMentions(root: string, session: string, mentions: string[]): void {
  const { sessions } = loadGuardState(MENTIONS_FILE, coerceMentions, root);
  const told = [...new Set([...(sessions[session] ?? []), ...mentions])];
  delete sessions[session];
  sessions[session] = told;
  const kept = Object.entries(sessions).slice(-SESSIONS_KEPT);
  saveGuardState(MENTIONS_FILE, { sessions: Object.fromEntries(kept) }, root);
}

/** The tracker's one sentence for a non-empty `systemTempMentions`. */
export function tempSentence(mentions: string[]): string {
  return (
    `fusion: this command names ${mentions.map((m) => `\`${m}\``).join(", ")} in the system temp directory, ` +
    "where files are lost at a reboot. Write intermediate files under the directory " +
    "`\"$FUSION_PLUGIN_ROOT/bin/fusion-tmp\" path` prints, and give `mktemp` a template there " +
    "(`rules/fusion-workbench-conventions.md` `## Intermediate files`). Nothing was blocked."
  );
}

/**
 * The session-start line, or `null`: on Prior, which starts neither `fusion`
 * nor `claude`; no checkout id or no `$HOME` (the question is then
 * undecidable); or both variables already resolve to `~/.fusion-tmp/<id>`. It
 * reads the environment the hook was started with,
 * so a sandbox's replaced Bash `TMPDIR` is invisible to it.
 */
export function tempRootLine(env: NodeJS.ProcessEnv, home: string | undefined, id: string | undefined): string | null {
  if (runsOnPrior(env) || !id || !home) return null;
  const want = join(home, FUSION_TMP_BASE, id);
  const wanted = realOrSelf(want);
  const off = (["CLAUDE_CODE_TMPDIR", "TMPDIR"] as const).flatMap((name) => {
    const v = env[name];
    if (!v) return [`${name} is unset`];
    return realOrSelf(v) === wanted ? [] : [`${name} is ${v}`];
  });
  if (off.length === 0) return null;
  return `fusion: start sessions with \`fusion\` rather than \`claude\`: ${off.join(", ")}, so temp files go where a reboot empties them; both should name ${want}.`;
}

const USAGE = "usage: temp-paths.js <settings path> <id> <yes|no> [--dry-run] | --sandbox <settings path>...";

function main(argv: string[]): number {
  if (argv[0] === "--sandbox") {
    if (argv.length < 2) {
      process.stderr.write(USAGE + "\n");
      return 2;
    }
    process.stdout.write(`sandbox=${sandboxEnabled(argv.slice(1)) ? "yes" : "no"}\n`);
    return 0;
  }
  const dryRun = argv[3] === "--dry-run";
  const [path, id, deny] = argv;
  if (argv.length !== (dryRun ? 4 : 3) || !/^[0-9a-f]{8}$/.test(id ?? "") || (deny !== "yes" && deny !== "no")) {
    process.stderr.write(USAGE + "\n");
    return 2;
  }
  try {
    const r = mergeSettingsFile(path, id, deny === "yes", dryRun);
    process.stdout.write(`added=${r.added}\ngrants_missing=${r.grantsMissing}\ndeny_missing=${r.denyMissing}\n`);
    return 0;
  } catch (e) {
    if (!(e instanceof UnparseableSettings)) throw e;
    process.stderr.write(`temp-paths: ${path} was not written: ${e.message}\n`);
    return 4;
  }
}

// Run only when executed as the entry, never when the hooks import the module.
function invokedAsEntry(): boolean {
  try {
    return !!process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}
if (invokedAsEntry()) process.exitCode = main(process.argv.slice(2));
