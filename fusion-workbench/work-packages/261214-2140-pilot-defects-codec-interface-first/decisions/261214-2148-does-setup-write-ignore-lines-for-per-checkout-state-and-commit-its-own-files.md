# Does setup write ignore lines for per-checkout state and commit its own files?

---
**Domain:** code
**Filed by:** implementation-planner, Kai Stalmann <ks@qantr.com>
**Cross-references:** `foreign:F11-fusion-vs-claude:261214-2048-fusion-change-requests-from-the-pilot.md` (F6, rank 10); `260825-1030_*_may-a-project-depart-from-the-four-class-partition-deliberately-and-say-so-once.md`; `260825-1030_*_does-setup-repair-a-gitignore-that-departs-from-the-four-class-partition.md`; `rules/workbench-tracking.md` `## Whether to track the workbench at all`

---

## Question

Every B run of the pilot ended with 8 to 15 untracked per-checkout entries: `.checkout-id`, `.check-stamps`, `.guard-state/*` and `monitor`. All three Sonnet setups ended uncommitted, and in b2-B-S no workbench file was ever tracked. Rank 10 asks that setup write ignore rules for the per-checkout state and commit its own files, after one question whose default is yes.

Both halves are rulings as the source stands, and no defect part was found to separate from them:

- `rules/workbench-tracking.md` says that whether a project tracks its workbench is the project's decision, and that fusion ships no `.gitignore` rule for it.
- `260825-1030_*_may-a-project-depart-…` (option 1, implemented `abb0238f`): an untracked, unignored class L entry is reported, not repaired. `.checkout-id` is the one exception. `/fusion:check gitignore` runs this only in a work tree that already tracks `fusion-workbench/`.

## Options

1. **Keep the ruling.** Setup reports the uncovered entries, and the project decides.
2. **Setup appends the class L ignore lines** (the `dir/*` form for `.guard-state/`) to the project root `.gitignore`, the way it appends the `.gitattributes` union line today: no question, a report of what it wrote. It commits nothing.
3. **Option 2, and setup commits its own files** (`.gitignore`, `.gitattributes`, the class R3 files) after one question whose default is yes. Tracking the rest of the workbench stays the project's choice.

## Constraints

- A tracked `.checkout-id` gives a wrong answer in every other clone, which is why it is the one entry repaired today. Any option that commits must never stage it.
- The `.gitignore` header in this repository records a defect: the `dir/` form blocks re-inclusion of files added later, while `dir/*` does not.

## Recommendation

None. Option 2 reverses the reported-not-repaired half of `260825-1030_*`, and option 3 also reverses the project-decides principle.

---
Answered: 261214-2148-does-setup-write-ignore-lines-for-per-checkout-state-and-commit-its-own-files.md `## Options` — option 2: setup appends the class L ignore lines to the root `.gitignore` without a question, reports them and commits nothing; this reverses the reported-not-repaired half of the two `260825-1030_*` records named above; ruled by user, Kai Stalmann <ks@qantr.com>

---
Implemented: `skills/check/SKILL.md` `## gitignore` and `rules/workbench-tracking.md` `## Setup writes the class L ignore lines` — Setup appends the class L ignore lines, reports them and commits nothing
