# Does a mode the user gives reach beyond the package it was set on, and does a held claim absorb a new brief?

---
**Domain:** code
**Filed by:** implementation-planner, Kai Stalmann <ks@qantr.com>
**Cross-references:** `foreign:F11-fusion-vs-claude:261214-2048-fusion-change-requests-from-the-pilot.md` (F2, F4, rank 8); `260827-1120_*_how-often-does-the-review-pass-run.md`; `260918-0804_*_what-stops-two-checkouts-from-working-one-job-when-the-work-hangs-on-no-item.md`; `rules/fusion-workbench-conventions.md` `## Work packages`

---

## Question

The pilot found the mode inconsistent from session 2 on: 10 sessions ran autonomous only, 7 ordinary only and 7 mixed. A mode stated once in session 1 was kept wherever later work landed in the first package and lost wherever a new package was filed. In b3-B-F four briefs were absorbed into one package. That package never closed, so it was never reviewed. Rank 8 asks for two changes:

- (a) a mode the user gives applies to the session and to every item filed in it;
- (b) a held claim never silently absorbs a new brief, which gets its own package and its own review.

Both change a ruling, so no plan step implements either:

- (a) conflicts with `rules/fusion-workbench-conventions.md` `## Work packages`. There `autonomous` is written only on the user's word, in the turn of that item's filing or claim, and "never from the brief's prose". `agents/orchestrator.md` adds: "A field on one item never rules on another item's state."
- (b) adds a question at every brief while a claim is held, where the orchestrator now asks only when it holds no claim (`260918-0804_*`). It also moves the review to the item level, which interacts with `260827-1120_*` (one review pass per package, at its closure).

Plan step 6 lowers the cost of today's behaviour without changing either ruling: a package whose plan is complete is offered for closure, so the next brief finds no claim to fall into.

## Options

1. **Keep both rulings.** Mode is per item and set on the user's word at that item. A brief arriving under a held claim goes into that item. Only plan step 6 lands.
2. **(a) only.** A mode stated in a session is written onto each item filed or claimed later in the same session, `set-mode --source` citing the sentence that stated it. The sentence must be written into each item's narrative, because the source is per item.
3. **(b) only.** With a claim held, a new brief is asked about once: does it belong to the held item or to a new one? A new one gets its own package. That package is reviewed at its own closure under `260827-1120_*`, unchanged.
4. **(a) and (b).**

## Constraints

- Rank 4 of the pilot (review per brief item, decoupled from closure) is held as a design change for the later discussion. Option 3 must not presuppose it.
- Every added question costs the round trips the pilot measured under F5 (7.5 answers per ordinary session).

## Recommendation

None. This is a scope decision about the mode, and it belongs in the same discussion as ranks 4 and 7.

---
Answered: 261214-2148-does-a-mode-reach-beyond-its-package-and-does-a-held-claim-absorb-a-new-brief.md `## Options` — option 2, part (a) only: a mode stated in a session is written onto each item filed or claimed later in that session, the sentence copied into each narrative; part (b) is deferred in 261217-2202-does-a-held-claim-absorb-a-new-brief.md; ruled by user, Kai Stalmann <ks@qantr.com>

---
Implemented: `agents/orchestrator.md` `## Work packages` and `skills/wp/SKILL.md` — a mode stated in a session reaches each item filed or claimed later in it (option 2); the held-claim half stays with the deferred 261217-2202-does-a-held-claim-absorb-a-new-brief.md
