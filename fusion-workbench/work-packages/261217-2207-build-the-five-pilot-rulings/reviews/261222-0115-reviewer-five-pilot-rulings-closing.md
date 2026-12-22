# Closing review: build the five pilot rulings, and the campaign sync merge fix

**Filed by:** reviewer, Kai Stalmann <ks@qantr.com>
**Reviewed-range:** `3b155fae..adb1a792`
**Not-opened:** `hooks/dist/lib/guard-state-file.d.ts`, `hooks/dist/lib/guard-state-file.js`, `hooks/dist/lib/temp-paths.d.ts`, `hooks/dist/lib/temp-paths.js`, `hooks/dist/tracker.d.ts`, `hooks/dist/tracker.js`, `hooks/dist/lib/staging-drift.d.ts`, `hooks/dist/lib/staging-drift.js`, `hooks/dist/staging-drift.d.ts`, `hooks/dist/staging-drift.js`, `hooks/dist/lib/campaign-sync.d.ts`, `hooks/dist/lib/campaign-sync.js`, `hooks/lib/__tests__/fixtures/surface-growth.golden`, `hooks/lib/__tests__/fixtures/rules-emission.golden`, `fusion-workbench/orchestrator-events.jsonl`, `261217-2212-plan-build-the-five-pilot-rulings.record.json`, `261221-1120-campaign-sync-rebases-a-merge-commit-flat.record.json`
**Work-item:** 261217-2207-build-the-five-pilot-rulings
**Review domain:** code

## Summary

The five rulings are built as worded, and the campaign sync merge fix does what its issue asks. `cd hooks && npm test` passes at `adb1a792` (82 files, 1 324 tests). One step left a shipped rule file structurally broken: step 4 spliced its new section into the middle of a table row in `rules/workbench-tracking.md`. The section heading that two records cite does not exist. Verdict: **revise**.

## Totals

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 1 (two places) |

## Findings by theme

### Shipped text broken or stale

**H1. `rules/workbench-tracking.md`: the class L section is spliced into the R3 row** (`b633ba18`). Issue `261222-0111-workbench-tracking-rule-section-spliced-into-the-r3-table-row.md`.

The insertion landed inside the inline code span `## The setup marker is written on change, not on every run` in the R3 cell:

- line 23: the R3 cell ends at "(`## Setup writes the class L ignore lines", with no closing backtick or `|`;
- line 25: the new paragraph, outside the table;
- line 27: a spurious heading `## The setup marker is written on change, not on every run`). The marker carries no path, … |`;
- line 28: the L row, orphaned under that heading.

`## Setup writes the class L ignore lines` exists nowhere. Line 11 cites it, and so does the `Implemented:` line of `261214-2148-does-setup-write-ignore-lines-for-per-checkout-state-and-commit-its-own-files.md`. The suite missed it because `gitignore-class-l.test.ts` and `staging-drift.test.ts` find the L row with `startsWith("| **L.")`, which still matches the orphaned line.

**L1. Two headers still state the earlier scope.** Issue `261222-0113-two-headers-still-state-the-scope-before-the-pilot-rulings.md`.

- `hooks/lib/guard-state-file.ts` header: "Two modules use it today". Five files call `loadGuardState`, `temp-paths.ts` new in `22eb3fc8`. The commit edited the routed-file list in the same header and left the count.
- `skills/check/SKILL.md` heading `## gitignore — a tracked workbench against the four-class partition`. The selector now runs in any work tree.

### The campaign sync merge skip (`3be0a006`, not part of this package)

The fix is correct. `hooks/lib/campaign-sync.ts` step 6 reads `git rev-list --merges --reverse <ref>..HEAD` only when nothing is deferred, notes each merge and skips the rebase. The push stays a fast-forward. With the upstream moved, the push is rejected and nothing is forced. Both cases in `campaign-sync.test.ts` fail before the change: the flattening rebase leaves `rev-list --merges main` empty on origin and prints no note. The `bin/fusion-campaign` header documents step 6 and the new `note=` value.

**M1. The orchestrator and the docs do not know the skip.** Issue `261222-0112-sync-merge-skip-is-not-named-where-the-orchestrator-reads-sync.md`.

`agents/orchestrator.md` sub-step 5a treats `state=rejected` as "report git's words". Here git's words are a non-fast-forward refusal, which does not say that fusion withheld the rebase. 5a reads no `note=` row. It also counts `rejected` among the cases "a later cycle can still rebase". With a merge in the range no cycle rebases until the user integrates the upstream. `docs/campaign.md` line 13 and the `lib/campaign-sync.ts` row of `README-hooks.md` describe sync as always rebasing.

### Per step: verified, no finding

**Step 1, temp advisory once per session** (`22eb3fc8`). Matches option 2. `untoldMentions` / `recordToldMentions` run on the `loadGuardState` seam with a total coercion. The file is capped at eight sessions. The write goes through `bestEffort`, so a failed write costs a repeat and never the sentence. A payload with no `session_id` is not throttled. The deny entries are untouched. The new test drives the real tracker and fails before the change: the second call returns the sentence instead of `undefined`. Accepted residual: two concurrent tracker calls can each read before either writes (last write wins), so a mention may be named twice. That is the cost the plan names.

**Step 2, pair completion in the lock** (`69b153cf`). Matches option 2. Checked against the code and by one extra run in a scratch repository:

- `missingHalves` adds only the other half of a staged pair, and only when that half is `??` or ` M`. It never adds a deletion or an `MM` half.
- The wrapper restores the caller's `GIT_CONFIG_*` before `git add` and before every `exec`, for `GIT_CONFIG_COUNT` unset, `0` and `N` alike.
- The project's hooks are forwarded by their original path, so `$0`-relative sourcing (husky) keeps working.
- `git rev-parse --git-path hooks` from a workbench below the toplevel gives a cwd-relative path even for a relative `core.hooksPath` (probed with git 2.53.0: `../.husky/_`). Prefixing `$PWD` is therefore correct.
- Scratch run of `with … git commit -- <narrative>` with a `commit-msg` hook in place: the control file landed, the `commit-msg` hook ran and saw `GIT_CONFIG_COUNT` empty, and the status came back clean.
- Tests (a), (c) and (d) fail before the change. (b) is a negative case and passes either way, which is right for it.

Untested but harmless: the forwarding of hooks other than `pre-commit`. Residual by construction, not a finding: inside the held region the override also reaches git calls in other repositories, such as `git submodule foreach git commit`. There the wrappers would run this project's hooks.

**Step 3, texts** (`c50e2109`). `rules/commit-lock.md` `### The lock completes a split pair`, part 37 and part 55 say what the lock adds and what it prints. `/fusion:commit` and `/fusion:cleanup` still say the lock serialises, which stays true. They do not tell the model to name a printed `pair completed` line to the user; only the orchestrator is told that. The plan scoped it that way. The pin's `between()` fix is real: the old form searched `"\n## "` from the start marker's own index and returned `""`, so `not.toMatch(/next commit/)` was vacuous until this commit.

**Step 4, ignore lines** (`b633ba18`). The loop matches option 2: it appends, prints, never commits and never asks. Probes run in a scratch repository under `bash` and `zsh` all behaved:

- an existing rule `fusion-workbench/.guard-state/`, a bare `.guard-state`, `fusion-workbench` ignored whole and `*`: no duplicate line, and nothing written where the whole workbench is ignored;
- a `.gitignore` with no final newline: terminated before the append;
- a second run: no byte changed;
- a nested `fusion-workbench/.gitignore` negating `.session-marker`: reported as "still not ignored, a nested ignore file overrules it".

Two minor points, neither filed. The "still not ignored" line repeats on every due run. A tracked class L entry is both reported "not repaired" by the first block and given an ignore line by the second, which does not untrack it. The new test and the rewritten codec test fail before the change. The plan's grep stop condition prints nothing.

**Step 5, session mode** (`62e61601`). Part 46, `skill-wp` part 12, the conventions clause and `docs/working-model.md` carry the five rules of the plan, the held-item answer of 261218 included. The pin covers each sentence. The `campaignScratch()` refactor loses no assertion. `campaign-overview` takes only `scratch` and `home` and keeps its own `env`, which never cut the identity exports. `campaign-sync` and `campaign-watch` take an `env` and `git` that are byte-for-byte the removed ones. The temp prefixes are unchanged.

**Step 6, stop conditions judged on evidence** (`c0639aed`). Part 48b step 3 matches part (b) of option 3. It judges each clause against evidence read in that step, and an executor's report or memory does not count. Every other clause goes to the user, and doubt goes to the user. The `Circle stop conditions` string stays, `holds — judged on <evidence>` is new, and `autonomous` is unchanged. No shipped text still says "put **all**", "You do not parse the clauses" or "is the whole of the enforcement". `docs/upgrading-to-v10-3.md` still describes the old read, which is history.

**Decision records** (`c474da85`). All five are `implemented`, and each `implementation_ref` names its step's commit.

## Cross-cutting observations

- The two defects in shipped prose passed a green suite because every test that reads a rule file looks up one line by prefix. None reads the structure around it. H1 is the instance; any table-row lookup by `startsWith` has the same blind spot.
- Every behavioural step has a test that fails without the change: steps 1, 2, 4 and the sync fix. Steps 5 and 6 are prompt text and rest on pins, which the plan states openly.

## Not verified

- `cd catalog && npm run render -- claude` followed by `git diff --exit-code agents/ skills/`: not run, because the render writes the tree and this pass is read-only. `cd catalog && npm test` and `cd codec && npm test`: not run.
- `hooks/dist/` currency against the sources: not compared. The hook tests drive the compiled entries and pass.

## Recommended sequencing

1. H1 before the package closes: a shipped rule file is broken, and a decision record's `Implemented:` line cites a heading that is not there.
2. M1 and L1 can follow as cleanup. M1 needs bytes on the orchestrator path, whose head-room is near zero.
