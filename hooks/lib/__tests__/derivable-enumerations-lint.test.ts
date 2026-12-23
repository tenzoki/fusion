import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { agentNames, pluginRoot } from "./helpers/citation-scan.js";

// ---------------------------------------------------------------------------
// Derivable-enumerations lint gate (Circle 260805-2005-textschicht-gegen-code-
// nachziehen, plan step 15).
//
// The shipped documentation carries several enumerations whose ground truth is
// the tree itself; which ones, and the staleness that motivated each, are
// listed in that plan step. This gate re-derives each from the tree and diffs
// it against the documented claim.
//
// THE BOUNDARY, stated plainly (the plan warns against overreach): only
// enumerations that are MECHANICALLY derivable are checked. Deliberately out
// of scope, and why:
//   - prose lists with no parseable shape (the "Conditional:" bullet names its
//     agent sets in running text; the check below asserts co-mention on one
//     line, not full set equality — a doc naming EXTRA agents next to a rule
//     file is not caught);
//   - spelled-out word counts in code comments ("the other thirteen read the
//     core half" in bin/fusion-rules) — pairing each word-number with the set
//     it derives from needs context a regex does not have; digit claims only;
//   - open-set surfaces: README.md names *some* skills in prose and never
//     claims completeness, so it gets the dangling-token check (every named
//     skill exists) but no completeness check.
//
// The documented-claim parsers are anchored to the current phrasing of the
// surfaces. If a surface is reworded, the parser finds nothing and the
// non-vacuity assertion fails loudly — the fix is to update the parser, not a
// silent pass. That trade (a lint that must follow phrasing changes) is what
// keeps the checks honest.
//
// This is a guard, not a fixer (rules/critical-stance.md §2): it reads and
// asserts, it never rewrites a document.
// ---------------------------------------------------------------------------

const read = (rel: string) => readFileSync(join(pluginRoot, rel), "utf-8");

// --- derived ground truth ---------------------------------------------------

/** Every skill: a directory under skills/ that carries a SKILL.md. */
function skillDirs(): string[] {
  return readdirSync(join(pluginRoot, "skills"))
    .filter((d) => existsSync(join(pluginRoot, "skills", d, "SKILL.md")))
    .sort();
}

/** The shipped prose surfaces that name skills: the four top-level docs and docs/. */
const SHIPPED_DOCS = ["README.md", "README-agents.md", "README-hooks.md", "CLAUDE.md"].concat(
  readdirSync(join(pluginRoot, "docs")).filter((f) => f.endsWith(".md")).map((f) => `docs/${f}`),
);

function libFiles(): string[] {
  return readdirSync(join(pluginRoot, "hooks", "lib"))
    .filter((f) => f.endsWith(".ts"))
    .sort();
}

// --- 1. the skill roster ----------------------------------------------------

describe("enumeration lint: the skill roster", () => {
  const dirs = skillDirs();

  /** Every `/fusion:<name>` token in a text. */
  const tokens = (text: string) => [...text.matchAll(/\/fusion:([a-z-]+)/g)].map((m) => m[1]);

  it("the tree has a plausible number of skills", () => {
    expect(dirs.length).toBeGreaterThan(10);
  });

  // RESTORED 2026-09-16, half of it. A `claudeMdDrift()` here asserted both
  // directions over CLAUDE.md and was retired as redundant; the open-set half
  // genuinely was, by "no shipped doc cites a phantom skill" below, whose
  // surface list names every doc. THE CLOSED HALF WAS NOT, and the retirement
  // comment's reason — that the table check below asserts it in both directions
  // — is about a different sentence in a different place. The roster passage
  // has since left CLAUDE.md for README-agents.md (`72911b86`), where it still
  // says a gate holds the closed direction, so what is restored is a gate over
  // THE SENTENCE THAT CLAIMS IT rather than over the file that used to carry it.
  // Issue 260916-1315.
  it("the sentence claiming every skill body is named there does name every one", () => {
    // Anchored to the claim, not to a file: the passage moved once already and
    // the gate did not follow it. It is also not the table check below — that
    // gates the table, and this bullet drifted on its own once, naming no `post`
    // while the table was complete (260908-1814).
    const claim = /asserts the match in the other direction too/;
    const carriers = SHIPPED_DOCS.filter((rel) => claim.test(read(rel)));
    expect(
      carriers,
      "no shipped doc claims the closed direction over its own skill list — if the " +
        "sentence was reworded, update this parser; if it was dropped, retire this check with it",
    ).toHaveLength(1);
    const line = read(carriers[0]).split("\n").find((l) => claim.test(l))!;
    expect(
      [...new Set(tokens(line))].sort(),
      `${carriers[0]}'s roster sentence claims to name every skill body, and does not`,
    ).toEqual(dirs);
  });

  it("README-agents' skill table has exactly one row per skill directory", () => {
    const rows = [
      ...read("README-agents.md").matchAll(
        /^\| `\/fusion:([a-z-]+)` \| `skills\/([a-z-]+)\/SKILL\.md` \|/gm,
      ),
    ];
    expect(rows.length, "the table parser found no rows — README-agents' table was reshaped; update the parser").toBeGreaterThan(0);
    const mismatched = rows.filter((m) => m[1] !== m[2]).map((m) => `${m[1]} vs ${m[2]}`);
    expect(mismatched, "a table row's slash command and file column disagree").toEqual([]);
    expect(rows.map((m) => m[1]).sort()).toEqual(dirs);
  });

  it("no shipped doc cites a phantom skill", () => {
    // Open-set direction only: prose may name any subset, but every name must
    // resolve to a real skill.
    const phantom: string[] = [];
    for (const rel of SHIPPED_DOCS) {
      for (const t of tokens(read(rel))) {
        if (!dirs.includes(t)) phantom.push(`${rel} cites /fusion:${t}`);
      }
    }
    expect(phantom, "citations of skills that do not exist").toEqual([]);
  });
});

// --- 1b. the /fusion:check selector roster ----------------------------------

describe("enumeration lint: the /fusion:check selector roster", () => {
  // The roster is stated twice: its authoring home is the selector table in
  // `skills/check/SKILL.md`, and `CHECK_SELECTORS` in `hooks/lib/checks-due.ts`
  // (Setup's `SEL` until 261020-0917 step 6) decides which checks are reported due. The two drifted in one
  // commit (`c9d4013d`) with a green suite, and the eleventh selector was
  // invisible to Setup until a reviewer read both files (260916-1310). This is
  // fix 2 of 260916-1323, which the cheaper fix could not afford at the time.
  //
  // Set equality, not order: the table's order is a reading order and the list's is
  // a reporting order, and neither is contractual, so a reorder is not a defect.
  it("the due computation's CHECK_SELECTORS holds exactly the selectors the check table documents", () => {
    const table = [...read("skills/check/SKILL.md").matchAll(/^\| `([a-z-]+)` \| /gm)].map((m) => m[1]);
    expect(
      table.length,
      "no selector rows found — `skills/check/SKILL.md`'s table was reshaped; update the parser",
    ).toBeGreaterThan(5);
    const sel = read("hooks/lib/checks-due.ts").match(/CHECK_SELECTORS = \[([^\]]*)\]/);
    expect(sel, "`hooks/lib/checks-due.ts` no longer declares `CHECK_SELECTORS = [...]` — update the parser").not.toBeNull();
    expect(
      [...sel![1].matchAll(/"([a-z-]+)"/g)].map((m) => m[1]).sort(),
      "CHECK_SELECTORS has drifted from the selector table: a selector missing here is a check " +
        "never reported due, and one only here is a check that can never run",
    ).toEqual([...table].sort());
  });
});

// --- 2. the agent count -----------------------------------------------------

describe("enumeration lint: agent counts stated as closed numbers", () => {
  const n = agentNames().length;

  // The digit-claim patterns the surfaces carry today. `expected` is derived, never written literally, so the
  // check follows the tree when an agent is added or removed. RETARGETED 2026-09-16: the first and third rows read
  // `README-agents.md` because their sentences moved there whole — the listing bullet and the `agents/*.md` layout row left `CLAUDE.md` in step 8 of `260916-1126_*_implementation-human-facing-docs-leave-claude-md.md`, and the parser follows the passage rather than dropping the check, exactly as the failure text below instructs. NEITHER ROW WAS DROPPED AS A DUPLICATE, and that was checked against the file before either was retargeted: `README.md`'s "N specialized agents" row gates a different file, and `README-agents.md`'s "of the N prompts" row gates a different sentence in the same file, so dropping either retarget would leave the digit that moved gated by nothing. No `rel`/`re` pair is repeated, so no claim is asserted twice.
  const CLAIMS: { rel: string; re: RegExp; expected: number; what: string }[] = [
    { rel: "README-agents.md", re: /\b(\d+) specialized agents\b/g, expected: n, what: "specialized-agents count" }, // was CLAUDE.md until the listing bullet moved
    { rel: "CLAUDE.md", re: /\bThe (\d+) agent prompts\b/g, expected: n, what: "agent-prompts count" }, // stayed: the Layout row's pointer sentence still carries the digit
    { rel: "README-agents.md", re: /\ball (\d+) inherit\b/g, expected: n, what: "inheriting-agents count" }, // was "the other N inherit", n - 1, until the orchestrator's `tools:` line went on 2026-09-13 and nothing stood outside the claim; parser updated rather than dropped, per the failure text below — and retargeted off CLAUDE.md the same way when the sentence carrying it moved
    { rel: "README.md", re: /\b(\d+) specialized agents\b/g, expected: n, what: "specialized-agents count" },
    { rel: "README-agents.md", re: /\bof the (\d+) prompts\b/g, expected: n, what: "prompt count" },
    { rel: "README-agents.md", re: /\bThe (\d+) agent prompts\b/g, expected: n, what: "agent-prompts count" }, // the moved Layout row carried this digit too, and no row followed it when the third row was retargeted (260916-2211_*_the-agent-prompts-digit-now-stands-in-two-files-and-the-claims-parser-gates-one-of-them.md)
  ];

  for (const c of CLAIMS) {
    it(`${c.rel}: every '${c.what}' claim equals the tree (${c.expected})`, () => {
      const hits = [...read(c.rel).matchAll(c.re)];
      expect(
        hits.length,
        `${c.rel} no longer carries a '${c.what}' claim matching ${c.re} — ` +
          `if the phrasing changed, update this parser rather than dropping the check`,
      ).toBeGreaterThan(0);
      for (const h of hits) {
        expect(
          Number(h[1]),
          `${c.rel} claims '${h[0]}' but the tree has ${agentNames().length} agents (${agentNames().join(", ")})`,
        ).toBe(c.expected);
      }
    });
  }
});

// --- 3. the always-on rule list ---------------------------------------------

/** What every dispatched agent gets: the block `bin/fusion-rules` skips for the
 *  orchestrator alone, in order, `$WORKBENCH_RULES` read as its default arm. */
function alwaysOnList(): string[] {
  const text = read("bin/fusion-rules");
  const block = /^if \[ "\$AGENT" != "orchestrator" \]; then\n([\s\S]*?)^fi$/m.exec(text)?.[1] ?? "";
  const sheet = /^\s*\*\)\s*WORKBENCH_RULES="([a-z-]+\.md)"/m.exec(text)?.[1] ?? "";
  return [...block.matchAll(/^\s+emit_if_exists "\$PLUGIN_RULES_DIR\/([a-z-]+\.md|\$WORKBENCH_RULES)"$/gm)].map((m) =>
    m[1] === "$WORKBENCH_RULES" ? sheet : m[1],
  );
}

describe("enumeration lint: the always-on rule list", () => {
  const list = alwaysOnList();

  it("the parser sees the block, agent-setup.md first, every file existing", () => {
    expect(list.length, "no emit_if_exists line found in the block that skips the orchestrator — bin/fusion-rules was reshaped; update the parser").toBeGreaterThanOrEqual(3);
    expect(list[0], "agent-setup.md must be emitted first (the Setup contract is read before the conventions)").toBe("agent-setup.md");
    const missing = list.filter((f) => !existsSync(join(pluginRoot, "rules", f)));
    expect(missing, "always-on rules that do not exist in rules/").toEqual([]);
  });

  it("README-agents' 'Always-on core' bullet names every file, in emission order", () => {
    const line = read("README-agents.md")
      .split("\n")
      .find((l) => l.includes("Always-on core"));
    expect(line, "README-agents.md no longer has an 'Always-on core' line — update the parser").toBeDefined();
    let at = -1;
    const problems: string[] = [];
    for (const f of list) {
      const idx = line!.indexOf(`\`${f}\``);
      if (idx === -1) problems.push(`${f} is always-on in bin/fusion-rules but missing from the bullet`);
      else if (idx < at) problems.push(`${f} appears out of emission order in the bullet`);
      else at = idx;
    }
    expect(problems, "the Always-on core bullet has drifted from the emit_if_exists block").toEqual([]);
  });
});

// --- 4. the conditional emission sets ---------------------------------------

interface ConditionalEmission {
  file: string; // rule-file basename
  agents: string[]; // derived agent set
  pluginRepoOnly: boolean;
}

/**
 * Derive (rule file -> agent set) from bin/fusion-rules' own shape: each
 * `IS_<X>_AGENT=1` case arm names its agents, and each indented
 * `emit_if_exists` sits inside an `if` naming either a flag or a literal
 * agent. Regex-level shell reading — if the script's shape changes, the
 * non-vacuity assertions below fail and this parser follows.
 */
function conditionalEmissions(): ConditionalEmission[] {
  const text = read("bin/fusion-rules");
  const flagAgents = new Map<string, string[]>();
  for (const m of text.matchAll(/^\s*([a-z|-]+)\)\s*IS_([A-Z_]+)_AGENT=1/gm)) {
    flagAgents.set(`IS_${m[2]}_AGENT`, m[1].split("|"));
  }
  const out: ConditionalEmission[] = [];
  let condition: string | null = null;
  for (const line of text.split("\n")) {
    if (/^if /.test(line)) condition = line;
    else if (/^fi\b/.test(line)) condition = null;
    const emit = line.match(/^\s+emit_if_exists "\$PLUGIN_RULES_DIR\/([a-z-]+\.md)"/);
    if (!emit || condition === null) continue;
    const flag = condition.match(/IS_[A-Z_]+_AGENT/)?.[0];
    const literal = condition.match(/"\$AGENT" = "([a-z-]+)"/)?.[1];
    const agents = flag ? flagAgents.get(flag) : literal ? [literal] : undefined;
    if (!agents) continue;
    out.push({
      file: emit[1],
      agents,
      pluginRepoOnly: condition.includes("IN_PLUGIN_REPO"),
    });
  }
  return out;
}

describe("enumeration lint: the conditional emission sets", () => {
  const emissions = conditionalEmissions();

  it("the parser sees the conditional blocks, and every derived agent is real", () => {
    expect(
      emissions.length,
      "no conditional emit_if_exists blocks derived — bin/fusion-rules was reshaped; update the parser",
    ).toBeGreaterThan(2);
    const known = new Set(agentNames());
    const phantom = emissions.flatMap((e) => e.agents.filter((a) => !known.has(a)));
    expect(phantom, "derived agent names that are not agents/<name>.md").toEqual([]);
  });

  it("accounts for every emit_if_exists line: an unparseable block fails loudly instead of vanishing", () => {
    // The completeness assertion the header's loud-failure promise needs
    // (issue 260806-1031): conditionalEmissions() drops an emission whose
    // if-condition it cannot classify (`if (!agents) continue`), and
    // alwaysOnList()'s strict regex drops a reshaped line — in both cases the
    // non-vacuity floors (> 2 / > 3) notice only TOTAL parser loss, so a
    // single new block in an unrecognized form went unchecked while the count
    // stayed green. Here a dumb count — every line whose command word is
    // emit_if_exists with a $PLUGIN_RULES_DIR argument, split by indentation —
    // must equal what the two parsers derived, and a shortfall names the
    // unaccounted rule files.
    const text = read("bin/fusion-rules");
    const dumbIndented: string[] = [];
    const dumbUnindented: string[] = [];
    for (const line of text.split("\n")) {
      const m = line.match(/^(\s*)emit_if_exists "\$PLUGIN_RULES_DIR\/([^"]+)"/);
      if (!m) continue;
      (m[1].length > 0 ? dumbIndented : dumbUnindented).push(m[2]);
    }

    const tally = (files: string[]) => {
      const c = new Map<string, number>();
      for (const f of files) c.set(f, (c.get(f) ?? 0) + 1);
      return c;
    };
    const unaccounted = (dumb: string[], parsed: string[]) => {
      const have = tally(parsed);
      const missing: string[] = [];
      for (const [f, n] of tally(dumb)) {
        if ((have.get(f) ?? 0) < n) missing.push(f);
      }
      return missing;
    };

    expect(
      unaccounted(dumbIndented.map((f) => (f === "$WORKBENCH_RULES" ? alwaysOnList()[1] : f)), [...emissions.map((e) => e.file), ...alwaysOnList()]),
      "indented emit_if_exists lines that conditionalEmissions() did not derive — " +
        "their if-condition is in a form the parser does not classify " +
        "(compound condition, two literals, a new flag convention); teach the parser " +
        "the new form so these emissions are checked again",
    ).toEqual([]);
    expect(dumbUnindented, "an unindented emit_if_exists line reaches the orchestrator too").toEqual([]);
  });

  it("README-agents co-mentions each conditional rule file with its full derived agent set", () => {
    // Co-mention on ONE line is the checkable half; the header's boundary note
    // says which half is not, and why.
    const lines = read("README-agents.md").split("\n");
    const problems: string[] = [];
    for (const e of emissions) {
      // The file may be spelled bare or as `rules/<file>`; the agent names are
      // required in their backticked form so prose words never satisfy them.
      const line = lines.find((l) => l.includes(e.file) && e.agents.every((a) => l.includes(`\`${a}\``)));
      if (!line) {
        problems.push(
          `no single line in README-agents.md names ${e.file} together with all of: ` +
            e.agents.join(", "),
        );
        continue;
      }
      if (e.pluginRepoOnly && !/own repo only/.test(line)) {
        problems.push(
          `${e.file} is emitted in the plugin's own repo only (the IN_PLUGIN_REPO gate), ` +
            `but the line naming it does not say 'own repo only'`,
        );
      }
    }
    expect(problems, "conditional-emission claims have drifted from bin/fusion-rules").toEqual([]);
  });
});

// --- 5. the README-hooks lib table ------------------------------------------

describe("enumeration lint: the hooks/lib file table in README-hooks.md", () => {
  it("lists exactly the lib/*.ts files that exist", () => {
    const documented = [
      ...read("README-hooks.md").matchAll(/^\| `lib\/([A-Za-z0-9-]+\.ts)` \|/gm),
    ].map((m) => m[1]);
    expect(
      documented.length,
      "no `| `lib/….ts` |` table rows found — README-hooks' files table was reshaped; update the parser",
    ).toBeGreaterThan(0);
    expect([...documented].sort()).toEqual(libFiles());
  });
});

// --- 6. DEFINITION_SITES echoed in README-hooks.md --------------------------

describe("enumeration lint: README-hooks.md's echo of the path-literal lint's DEFINITION_SITES", () => {
  it("every declared definition site is named where README-hooks.md describes the list", () => {
    const src = read("hooks/lib/__tests__/path-literal-lint.test.ts");
    const arr = src.match(/const DEFINITION_SITES = \[([\s\S]*?)\];/);
    expect(arr, "path-literal-lint.test.ts no longer declares DEFINITION_SITES — update both lints").not.toBeNull();
    const sites = [...arr![1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
    expect(sites.length).toBeGreaterThan(2);

    const host = read("README-hooks.md"); // RETARGETED 2026-09-16: the description lives in the troubleshooting table, which moved whole out of `CLAUDE.md` in step 8 of `260916-1126_*_implementation-human-facing-docs-leave-claude-md.md`. The gate follows the passage to its new home rather than being dropped; nothing here is weakened, only re-pointed.
    expect(
      host.includes("DEFINITION_SITES"),
      "README-hooks.md no longer mentions DEFINITION_SITES — if the description moved, update this check",
    ).toBe(true);
    const missing = sites.filter((s) => {
      const base = s.split("/").pop()!;
      return !host.includes(base);
    });
    expect(
      missing,
      `README-hooks.md describes DEFINITION_SITES but no longer names: ${missing.join(", ")} — ` +
        `its description drifted from the test's declared list`,
    ).toEqual([]);
  });
});

// --- 7. the bin/ helper roster in README-hooks.md ---------------------------

/** Every bin/ helper: a regular file directly under bin/. No extension filter —
 *  the helpers are extensionless executables (plus the compiled `monitor`), so
 *  the roster is simply "what is there", minus dotfiles. */
function binHelpers(): string[] {
  return readdirSync(join(pluginRoot, "bin"), { withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith("."))
    .map((e) => e.name)
    .sort();
}

describe("enumeration lint: the bin/ helper roster in README-hooks.md", () => {
  // A closed enumeration in both directions: the roster is where a reader looks up what a helper is for,
  // and a helper with no row is invisible there (five were, until the Circle that added this check). It
  // moved off CLAUDE.md's Layout table on 2026-09-12, off all eleven dispatch paths with it, and this check followed it: 260911-2237_*_where-does-the-bin-helper-roster-belong-when-a-third-of-claude-md-is-pointers-charged-eleven-times.md
  //
  // NOT checked here, deliberately: the workbench's tracked-file count. The
  // Layout row for `fusion-workbench/` used to carry one ("612 files since
  // e8988d9"), and it was DELETED rather than gated, because the sentence's
  // point survives without a number. There is no documented value left to diff
  // against — do not add a count check here, and do not restore the count in
  // CLAUDE.md so that one becomes possible.
  const helpers = binHelpers();

  /** The documented claim: roster rows opening `| `bin/<name>` |`. Anchored to
   *  the table's row shape, like every other parser in this file — a reshaped
   *  table makes this find nothing and the non-vacuity assertion below fails
   *  loudly. Update the parser then; never soften it into a fuzzy match. */
  function documentedRows(text: string): string[] {
    return [...text.matchAll(/^\| `bin\/([A-Za-z0-9._-]+)` \|/gm)].map((m) => m[1]);
  }

  function drift(files: string[], rows: string[]): string[] {
    const problems: string[] = [];
    const documented = new Set(rows);
    for (const f of files) {
      if (!documented.has(f)) {
        problems.push(`bin/${f} exists but README-hooks.md's roster has no row for it`);
      }
    }
    for (const r of documented) {
      if (!files.includes(r)) {
        problems.push(`README-hooks.md's roster has a row for bin/${r} but that file does not exist`);
      }
    }
    const seen = new Map<string, number>();
    for (const r of rows) seen.set(r, (seen.get(r) ?? 0) + 1);
    for (const [name, n] of seen) {
      if (n > 1) problems.push(`README-hooks.md's roster has ${n} rows for bin/${name}`);
    }
    return problems;
  }

  it("the tree has a plausible number of helpers", () => {
    expect(helpers.length).toBeGreaterThan(5);
  });

  it("every bin/ helper has a roster row, and no row names a file that does not exist", () => {
    const rows = documentedRows(read("README-hooks.md"));
    expect(
      rows.length,
      "no `| `bin/…` |` rows found — README-hooks.md's roster was reshaped; update the parser",
    ).toBeGreaterThan(0);
    expect(drift(helpers, rows), "the bin/ roster has drifted from README-hooks.md").toEqual([]);
  });

  it("mutation check: a scratch helper would be reported", () => {
    // toContain, not toEqual: with a REAL drift present the corpus test above
    // already fails, and this fixture should not fail a second time over it.
    const problems = drift([...helpers, "fusion-scratch-helper"], documentedRows(read("README-hooks.md")));
    expect(problems).toContain(
      "bin/fusion-scratch-helper exists but README-hooks.md's roster has no row for it",
    );
  });
});
