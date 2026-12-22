# Follow-up review: the fix for the closing review of the five pilot rulings

**Filed by:** reviewer, Kai Stalmann <ks@qantr.com>
**Reviewed-range:** `db07f3b7..380d01b5`
**Not-opened:** `fusion-workbench/orchestrator-events.jsonl`
**Work-item:** 261217-2207-build-the-five-pilot-rulings
**Review domain:** code

## Summary

Commit `ca014bec` fixes all three findings of `261222-0115-reviewer-five-pilot-rulings-closing.md`, each against its own acceptance. `380d01b5` adds one event-log row and nothing else. At `ca014bec` the hook, catalog and codec suites all pass, and a fresh render of the catalog leaves `agents/` and `skills/` unchanged. Nothing new is filed. Verdict: **accept**. The package can close.

## Totals

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 0 |

## Findings by theme

### H1: the tracking table (`261222-0111-workbench-tracking-rule-section-spliced-into-the-r3-table-row.md`): fixed

- The `## The four classes` table of `rules/workbench-tracking.md`, from its header row down to the blank line, is byte-identical to `b633ba18^` (`diff` of the two blocks is empty). The R3 row ends with "ruled 2026-09-24). |" again.
- `grep -n '^## '` lists `## Setup writes the class L ignore lines` once, at line 77. It sits after `## The event log carries a union merge driver` (line 50), where the plan put it. No heading contains a backtick or a `|`.
- Line 11's citation of that heading now resolves. So does the `Implemented:` line of `261214-2148-does-setup-write-ignore-lines-for-per-checkout-state-and-commit-its-own-files.md`.
- The paragraph is unchanged from the spliced text. Only its position moved.
- New test `reads the L row out of an intact four-class table` in `hooks/lib/__tests__/gitignore-class-l.test.ts:203-204`. It takes the rows as one block from the header row on and checks four things: the prefixes R1, R2, R3 and L in order, that the fourth row is the one the probes use, the R3 ending, and that every row ends in " |" with balanced backticks. It also rejects any level-2 heading with a backtick or `|`. I ran it in a scratch worktree at `ca014bec`. It passes as committed. With the file swapped for its `adb1a792` content it fails and the other two tests still pass.

### M1: the sync merge skip (`261222-0112-sync-merge-skip-is-not-named-where-the-orchestrator-reads-sync.md`): fixed

Checked against `hooks/lib/campaign-sync.ts:310-331` and its header at lines 66-80. The rebase is skipped while a path is deferred, or when `rev-list --merges <ref>..HEAD` is non-empty, and each merge gets one `rebase-skipped-merge` note. The push is still attempted, and a refusal returns `state: "rejected"`.

- Sub-step 5a, in `catalog/profiles/orchestrator/parts/37-claude.md:31` and as rendered in `agents/orchestrator.md:130`. It now reads the `note=rebase-skipped-merge` row: "the range holds a merge, which sync never rebases; on `rejected` the user integrates the upstream (e.g. merges it)". The "can still rebase" list now says "`rejected` with no merge note". The closing sentence lists "a merge note" among the cases where git's hash stands. All three match the acceptance and the code.
- Edge case checked, no defect. The merge probe runs only when nothing is deferred (`campaign-sync.ts:313`). A cycle with both a deferral and a merge therefore prints no merge note. 5a then reads a `rejected` there as "no merge note" and holds the hash. That is the safe side, and the next cycle without a deferral prints the note.
- The two cuts in part 07 keep their meaning:
  - the STEP 0b sentence still says to re-copy every time, copy to a temp file, `mv` atomically, and that this is safe while a monitor runs;
  - the child-runs bullet still says each child runs its own rules check for its domain.
  
  The `orchestrator.md` row of `surface-growth.golden` moves from 98 928 to 98 926 bytes. The growth bound passes in the green suite.
- `docs/campaign.md:13` names both cases that skip the rebase: the deferral, and a range holding a merge (`note=rebase-skipped-merge`). It also names the `rejected` outcome until the user integrates. That matches the header.
- `README-hooks.md`: the `lib/campaign-sync.ts` row (line 281) names the merge skip beside the deferral, and the `bin/fusion-campaign` row (line 378) gains "rebase (never over a merge)". `bin/fusion-campaign:646` already documented the note.

### L1: two headers (`261222-0113-two-headers-still-state-the-scope-before-the-pilot-rulings.md`): fixed

- `hooks/lib/guard-state-file.ts:33-35` names four callers: `citation-form.ts`, `review-coverage.ts`, `staging-drift.ts` and `temp-paths.ts`. That matches `grep -l loadGuardState hooks/lib/*.ts` minus the seam itself. The header comment in `hooks/dist/lib/guard-state-file.js` and `.d.ts` is identical to the source.
- The selector heading reads `## gitignore — class L ignored; a tracked workbench against the four-class partition`, in part `catalog/profiles/skill-check/parts/34-neutral.md` and rendered at `skills/check/SKILL.md:256`. The `## gitignore` prefix lookups (`gitignore-class-l.test.ts`, `codec/src/__tests__/install.test.ts`) still match.

### The earlier findings list

The closing review had H1, M1 and L1 (two places). All three are fixed above. Their issue records are `closed`, disposition `fixed`. The two points that review left unfiled ("still not ignored" repeats on every due run, and a tracked class L entry is reported and also gets an ignore line) stay unfiled by its own judgement, and this pass does not reopen them. No finding of the earlier review is left open.

## Verification run

In a scratch worktree at `ca014bec`, removed afterwards:

- `cd catalog && npm run render -- claude`, then `git status`: no change.
- `cd hooks && npm test`: 82 files passed, 1 skipped; 1 325 tests passed, 14 skipped.
- `cd catalog && npm test`: 5 files, 309 tests passed.
- `cd codec && npm test`: 23 files passed; 1 943 tests passed, 13 skipped.

## Cross-cutting observations

- The test gap the earlier review named (a lookup by row prefix that never sees the structure around the row) is closed for this one table. Other prefix lookups into rule-file tables keep the same blind spot. That was an observation then, not a finding, and stays one.
- Not a defect: `docs/campaign.md:81` ends with "With no helper installed, or a branch with no upstream, nothing rebases and git's hash stands as before". It gives examples and does not name the merge case, which 5a now covers. The sentence stays true as worded.

## Recommended sequencing

Nothing blocks the package. Close it.
