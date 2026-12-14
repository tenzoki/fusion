# Closing review: the pilot defects, codec interface first (13.6.2)

**Filed by:** reviewer, Kai Stalmann <ks@qantr.com>
**Reviewed-range:** `87ad7acc..bf5bf302`
**Not-opened:** none
**Cross-references:** `261214-2148-plan-pilot-defects-codec-interface-first.md`; `foreign:F11-fusion-vs-claude:261214-2048-fusion-change-requests-from-the-pilot.md`; issues `261214-2359-record-path-decides-workbench-containment-lexically.md`, `261214-2359-record-path-copies-the-pair-grammar-and-misses-the-evidence-pair.md`, `261214-2359-the-one-closing-question-has-no-way-to-decline-the-finish.md`

The catalog parts and `hooks/dist/` were read as diffs. The planner's `20-neutral.md` split is lossless: the old part equals the new `20-neutral.md` followed by `20b-neutral.md`, and the Claude-only sentence sits in `20a-claude.md` between them. The compiled `hooks/dist/` diff matches the sources line for line in what it changes. `committed-dist.test.ts` holds that too. The range's base, `87ad7acc`, is the package's own filing commit (workbench only) and lies outside the range.

## Summary

All eight plan steps landed as the plan describes. None of the five open decisions in this package has any of its options implemented. The autonomous closure wording does not widen what the mode answers. The new resolver works on the pilot's failing case (a narrative `.md`), on basenames and on ambiguity. It has two Medium defects, though: it decides containment lexically, and it re-derives the pair grammar that `hooks/lib/stores.ts` already owns. The merged closing question has a Medium gap of its own. None of the three blocks the 13.6.2 tag.

## Totals

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 3 |
| Low | 0 filed; three observations below, not filed |

## Findings

### 1. The resolver decides "inside the workbench" lexically (Medium)

`hooks/lib/record-path.ts` `inside` and `controlPathOf` compare spellings with `path.relative`, with no `realpath`. `bin/fusion-workbench-root` prints `pwd -P`, so the workbench is physical, and an absolute argument spelled through a symlink is refused. Verified on this machine, where `/projects` → `System/Volumes/Data/Projects`:

```
./bin/fusion-record show /projects/productive/F04-FUSION/fusion/fusion-workbench/work-packages/261214-2140-pilot-defects-codec-interface-first/plans/261214-2148-plan-pilot-defects-codec-interface-first.md
fusion-record: … lies outside the workbench /System/Volumes/Data/Projects/productive/F04-FUSION/fusion/fusion-workbench   (exit 2)
```

`bin/fusion-rules` prints `/projects/...` paths in this very checkout. A relative path works because Node's `process.cwd()` is physical.

The other direction is not refused by the resolver. `show ../../etc/package.json` falls through the `arg.includes("/")` branch as given and exits 0 with the codec's `schema-invalid` answer (`workbench_path` in `codec/schemas/common.schema.json` refuses `..`). Nothing escapes, because the codec's schema holds. But the header promises exit 2 for an unresolved path, and the absolute branch refuses the same target.

Scope: `fusion-record show`, and every path flag of `fusion-write` (through `resolved` in `hooks/lib/record-write.ts`). Issue `261214-2359-record-path-decides-workbench-containment-lexically.md`.

### 2. A third, unpinned copy of the control-file grammar, and the evidence pair is missed (Medium)

`CONTROL` in `record-path.ts` copies `$defs/record_selector`'s pattern from `codec/schemas/protocol.schema.json`. The copy is character-for-character equal today, but nothing holds it equal. `hooks/lib/stores.ts` already exports the grammar (`isControlFile`, `narrativeOf`, the three suffix constants, `CAMPAIGN_RECORD`). `hooks/lib/__tests__/fusion-stores.test.ts` pins that copy against the codec's predicate because the two drifted once (`261109-0814-the-control-file-predicate-test-no-longer-sees-what-the-codec-admits.md`). This answers the dispatch's drift question: yes, it can drift, and no test would see it.

The hand-coded inverse mapping covers `.record.json` and `package.json` but not the third pair `narrativeOf` knows, a report and its `.evidence.json`. Verified: `show 261028-0810-reviewer-closing-review-of-prior-handover-f-13-4-1-and-request-77.md` exits 2 ("has no control file beside it"), with the evidence record beside it. `bin/fusion-write`'s header says `--evidence` "also takes a narrative path". Issue `261214-2359-record-path-copies-the-pair-grammar-and-misses-the-evidence-pair.md`.

### 3. The merged closing question cannot decline the Finish (Medium)

`agents/orchestrator.md` `## Closing a work package` step 3 now asks the Finish and the clauses as "one stop". It defines only the clause half: a multi-select of the clauses that do not hold, with unmarked meaning holds. No option declines the Finish, and nothing says whether a failing clause holds it back. The only consequence stated is to carry the clause into the closure note. Before the merge the Finish had its own confirmation (`## Work packages`, "Each is confirmed for that operation"). `closure-after-complete-plan-pin.test.ts` pins the sentences as they stand. Ordinary mode only. Issue `261214-2359-the-one-closing-question-has-no-way-to-decline-the-finish.md`.

## Points the dispatch asked about, checked and clean

- **Ambiguity.** A basename or `_*_` glob with more than one match is refused, and every match is named. Verified with `show '261214-2148-*.md'` (6 named, exit 2) and `show package.json` (76, exit 2). The resolver never picks one.
- **Migration originals.** `lookup` filters through `isMigrationOriginal` (`hooks/lib/citation-corpus.ts`, `^archive/migrations/[^/]+/originals/`), the conventions' exclusion. The rest of `archive/` stays in the lookup, as `## Filename Patterns` requires.
- **Cost of the lookup.** One recursive `readdirSync` per basename call, over 5 771 files here. `show <basename>` took 0.42 s wall.
- **The `.origin` fallback** (`bin/fusion-workbench-root`). It runs only after the walk-up fails. With `HOME` unset, `${HOME:-/nonexistent}` exits 1 under `set -u`. Both sides are compared physically (`pwd -P`). The id segment must be 8 hex characters, and the named root must hold `fusion-workbench/.fusion-setup`. Nothing is created. A hostile `.origin` needs write access to `~/.fusion-tmp`, which already grants more than this. Residual, not filed: a stale `.origin` naming a path where a *different* clone now stands with a marker resolves to that clone, because the fallback does not compare `fusion-workbench/.checkout-id` to the directory's id. The cost is that one scratch directory serves the wrong checkout, and `fusion-tmp path` from there prints that clone's own directory. Comparing the two would close it in one line.
- **mktemp.** The BSD claim was re-measured: `TMPDIR=~/.fusion-tmp/114caf11/ mktemp -d` and `mktemp` both created under `/var/folders/…/T/` on macOS 27.2. `bareMktempLeaves` treats a missing platform, `HOME` or `TMPDIR` as leaving, so it fails toward speaking. The sandbox residual is named in `hooks/lib/temp-paths.ts` and in `hooks/tracker.ts` header 0d.
- **Autonomous closure.** Step 5's new clause and `## Closing a work package`'s "or under `autonomous` the field once its plan is complete" restate `## Work packages`' sentence "its finish once its plan is complete, are confirmed by the field". That sentence was already present at `87ad7acc`, and it implements the finish gate named in `260922-1028_*_which-gates-does-the-autonomous-mode-answer-beyond-the-plan-the-claim-and-the-finish.md`. The step-1 hold ("only when the work is visibly not done on disk") is unchanged. No new gate is answered.
- **The five decisions.** No mode propagation and no brief question: Step 4 item 1's "`mode` `autonomous` answers nothing here" stands. `skills/setup/SKILL.md` is untouched. There is no throttle, and the deny is untouched (`bin/fusion-tmp` is not in range). `bin/fusion-commit-lock` is not in range, and the shape rule stands. `codec/contract/transitions.json` is not in range, and step 3 keeps "It is a question, not a check".
- **Staging check.** Step 4 item 7 is gone, and its read now sits in item 4. The two `### Step 4` item references in `hooks/lib/staging-drift.ts` and `hooks/staging-drift.ts` now say item 4. No other reference to the old item 7 remains (`grep` over `agents/`, `skills/`, `rules/`, `README*.md`).

## Cross-cutting observations

- **Findings 1 and 2 share one root.** The resolver was written beside the path and pair helpers the hooks already have, not on top of them. Rebuilding `controlPathOf` on `stores.ts`, with containment decided on resolved paths, closes both issues in one change.
- **The `.origin` fallback changes the answer for every caller of `fusion-workbench-root`**, not only `fusion-tmp`. Under the launcher, `tmpdir()` is the scratch directory, so a test fixture with no marker now resolves the developer's real workbench. Five tests needed a fake `HOME` for exactly that reason (`fusion-claimed-package`, `fusion-paths`, `fusion-session-domain`, `record-archive`, `round-trip-cli`). The plan anticipated that callers inherit the fallback. It did not anticipate that tests would. inference: a fixture that *writes* rather than asserting the old exit 1 would write into the real workbench and stay green. After the full suite I compared `git status --short fusion-workbench` with the session-start snapshot (result in the Verification line).

## Prompt-growth head-room left

inference: computed from the plan's measured margins minus this range's golden deltas, not printed by the suite.

| Bound | Plan margin | Spent | Left |
|---|---|---|---|
| `agents/*.md` | 953 B | +327 B (planner +156, orchestrator +171) | 626 B |
| `skills/*/SKILL.md` | 1 584 B | −18 B | 1 602 B |
| hook-test lines | 237 | +106 | 131 |
| conventions (charged to all eleven dispatch paths) | 2 841 B on `reviewer` | +9 B | 2 832 B |

Every step stayed inside its own ceiling. Step 2 spent 9 B of the 80 it was allowed.

## Recommended sequencing

1. The tag can go. None of the three findings is a regression of a shipped behaviour. The resolver is new, and a refused symlink path is the same answer `fusion-write` gave every narrative path before.
2. Next fix, one change: issues 1 and 2 together (shared root).
3. Issue 3 needs one sentence. If the plan did not intend an answer, whether a failing clause holds the Finish is the user's call.

Verification: at the work tree on `bf5bf302`, `cd catalog && npm test` exit 0 (309 passed), `cd codec && npm test` exit 0 (1940 passed, 13 skipped), `cd hooks && npm test` exit 0 (1313 passed, 14 skipped). Afterwards `git status --short fusion-workbench` showed only the entries present at session start plus this review and its three issues, so no test wrote into the real workbench on this run. Resolver probes: `fusion-record show` by narrative, by basename, by a `_*_`-style glob (6 matches, exit 2) and by `package.json` (76 matches, exit 2); through the `/projects` symlink (exit 2, finding 1); `../../etc/package.json` (exit 0, codec schema-invalid, finding 1); a review report with evidence beside it (exit 2, finding 2). `mktemp` re-measured on macOS 27.2.
