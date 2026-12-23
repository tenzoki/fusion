# May a helper stage the control file beside a narrative the caller named?

---
**Domain:** code
**Filed by:** implementation-planner, Kai Stalmann <ks@qantr.com>
**Cross-references:** `foreign:F11-fusion-vs-claude:261214-2048-fusion-change-requests-from-the-pilot.md` (F7, rank 11); `260824-2013_*_how-is-a-marker-rename-performed-and-staged-and-by-whom.md`; `260811-0114_*_the-queue-rebuild-and-its-history-file-never-entered-a-commit-and-survive-only-in-the-working-tree.md`; `agents/orchestrator.md` `## Staging check`

---

## Question

The pilot counted 45 `HEAD moved and N record(s) … are still uncommitted` advisories, typically a plan's `.record.json` left out while its narrative was committed. Rank 11 asks that `fusion-write` return the paths it wrote and that the commit helper add the companion `.record.json` itself.

The first half already holds. `fusion-write` prints a `path=` line per control file it wrote. Plan step 5 fixes the measured gap: the staging read the orchestrator already takes before its commit now feeds this commit's list, where it used to feed the next one.

The second half reverses a stated design. `agents/orchestrator.md` `## Staging check` says: "Nothing here adds a path to the index on your behalf, because a mechanism that did would be a second author of the staging list". The shape rule says every path passed to `git add` is one the caller wrote out. Who may stage at all is `260824-2013_*`.

## Options

1. **Keep the shape rule.** Plan step 5 alone.
2. **`fusion-commit-lock with` completes pairs.** For each narrative or control file the held command stages, the helper also stages the other half of the pair when that half is modified or untracked. It prints each path it added. Nothing else is added.

## Constraints

- Option 2 must not reopen the `git add -u` defect (`f38f37d`). It adds only the named file's own pair partner, never a directory.

## Recommendation

Option 1 until step 5 is measured. Step 5 removes the cause the pilot measured (the read came before the commit, but its rows went into the next one). Option 2 is worth its exception to the shape rule only if misses remain after that.

---
Answered: 261214-2148-may-a-helper-stage-the-control-file-beside-a-narrative-the-caller-named.md `## Options` — option 2: `fusion-commit-lock with` stages the modified or untracked other half of each staged pair and prints each path it added, nothing else; ruled by user, Kai Stalmann <ks@qantr.com>

---
Implemented: `bin/fusion-commit-lock` `with` and `hooks/lib/staging-drift.ts` `missingHalves` — the lock stages the missing half of a pair the held command staged and prints it; documented in `rules/commit-lock.md` `### The lock completes a split pair` (c50e2109)

---
Superseded by: `261223-0934-does-one-thread-do-the-work-by-default-and-which-earlier-rulings-does-that-end.md` — the lock also adds the event log to an ordinary commit
