# Does the system-temp deny stay as it is, and does the temp advisory repeat for a path it already named?

---
**Domain:** code
**Filed by:** implementation-planner, Kai Stalmann <ks@qantr.com>
**Cross-references:** `foreign:F11-fusion-vs-claude:261214-2048-fusion-change-requests-from-the-pilot.md` (F9, rank 13); `261028-0708-perfect-location-for-fusion-intermediate-files.md`; `bin/fusion-tmp` header, `The deny entries`; `hooks/tracker.ts` header, job 0d

---

## Question

Rank 13 has three parts. Plan step 4 fixes the first: the bare-`mktemp` branch predicted a system-temp landing that holds only for BSD `mktemp`, and that produced 48 false advisories. Two parts remain, and each reverses a stated design:

- **The deny.** Setup writes `Edit(//tmp/**)` and its siblings into `permissions.deny`. The deny blocks Bash redirections and file commands into the system temp directory (b3-B-S s5: "Output redirection to '/tmp/check.out' was blocked by a deny rule"). The advisory only reports a mention, and Python writes pass both. The `bin/fusion-tmp` header measured this split and accepted it, after discussion `261028-0708-…`.
- **Repetition.** The tracker header says job 0d has "no event row and no throttle". One path, `/tmp/stockroom-review.NlNgRz`, was named 12 times in one run, and about 100 true advisories changed no behaviour.

## Options

1. **Keep both.** Only plan step 4 lands.
2. **Throttle the advisory.** Each mention is named once per session, through a throttle record under `.guard-state/` on the `loadGuardState` seam. The deny stays.
3. **Option 2, and drop the deny.** The advisory becomes the only signal, and Bash writes into the system temp directory are no longer blocked.

## Constraints

- A throttle record is a new class L file under `.guard-state/`. `rules/workbench-tracking.md` lists the files written there, so that list is edited in the same change.

## Recommendation

Option 2. It removes the repetition the pilot measured and leaves the deny, whose blocking is the measured and accepted behaviour.

---
Answered: 261214-2148-does-the-system-temp-deny-stay-and-does-the-temp-advisory-repeat.md `## Options` — option 2: each mention is named once per session through a throttle record, the deny stays; ruled by user, Kai Stalmann <ks@qantr.com>

---
Implemented: `hooks/lib/temp-paths.ts` `observeTempPathsForModel` and the temp-mentions throttle record — each system-temp mention is named once per session; the deny stays
