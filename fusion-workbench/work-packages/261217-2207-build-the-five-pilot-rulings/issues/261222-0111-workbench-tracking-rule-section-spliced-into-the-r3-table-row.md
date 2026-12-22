rules/workbench-tracking.md: the new class L section is spliced into the R3 table row
---
Commit `b633ba18` inserted the paragraph "Class L is the one class whose answer does not depend on whether the workbench is tracked …" in the middle of the R3 row of the `## The four classes` table. The insertion landed inside an inline code span, `## The setup marker is written on change, not on every run`, so the row, the table and the heading structure are broken.
---
**Filed by:** reviewer, Kai Stalmann <ks@qantr.com>

Evidence, `rules/workbench-tracking.md` at `adb1a792`:

- Line 23: the R3 row ends mid-cell at "(`## Setup writes the class L ignore lines" with no closing backtick and no closing `|`.
- Line 25: the new paragraph stands outside the table.
- Line 27: a spurious level-2 heading, "## The setup marker is written on change, not on every run`). The marker carries no path, …|", made out of the rest of the R3 cell.
- Line 28: the class L row is now orphaned under that heading, so it is a table row with no table header.
- No heading `## Setup writes the class L ignore lines` exists in the file (`grep -n '^## ' rules/workbench-tracking.md`). Two places cite it: line 11 of this file, and the `Implemented:` line of `261214-2148-does-setup-write-ignore-lines-for-per-checkout-state-and-commit-its-own-files.md`.

Why the suite stayed green: `gitignore-class-l.test.ts` and `staging-drift.test.ts` locate the class L row with `startsWith("| **L.")`, which still matches the orphaned line 28. No test reads the R3 row or the heading list.

Fix direction: restore the R3 row to its text before the commit (`git show b633ba18^:rules/workbench-tracking.md`). Move the paragraph into its own `## Setup writes the class L ignore lines` section. The plan (`261217-2212-plan-build-the-five-pilot-rulings.md`, step 4) put it beside the union-driver section, `## The event log carries a union merge driver`.

Acceptance: `grep -n '^## ' rules/workbench-tracking.md` lists `## Setup writes the class L ignore lines` once and no heading that contains a backtick or a `|`. The four class rows R1, R2, R3 and L stand in one contiguous table under its header row. The R3 row's cell ends with "ruled 2026-09-24). |" as it did at `b633ba18^`. A test that reads the table as one block and asserts four class rows fails on the current file and passes on the fix.

Resolved: 2026-12-22 by code-implementer. The R3 row of `rules/workbench-tracking.md` is restored byte for byte from `b633ba18^` (the four class rows R1, R2, R3 and L stand in one table again), and the class L paragraph is its own section `## Setup writes the class L ignore lines`, after the union-driver section. `hooks/lib/__tests__/gitignore-class-l.test.ts` gains a test that reads the table as one block: four contiguous rows R1, R2, R3, L, the row the probes use is the fourth, R3 ends with "ruled 2026-09-24). |", every row ends with " |" with balanced backticks, and no level-2 heading holds a backtick or a `|`. It fails on the file at `adb1a792` and passes on the fix. Uncommitted.
