The merged closing question names no way to decline the Finish, and no rule for a clause the user marks as not holding
---
Plan step 6 merged the Finish confirmation and the stop-condition read-back into one question. `agents/orchestrator.md` `## Closing a work package` step 3 now reads: "In any of those three cases the question confirms the Finish alone. Otherwise put **all** remaining clauses in that question: a numbered list, multi-select for the clauses that do **not** hold (unmarked = holds). One stop for the Finish and every clause." (rendered from `catalog/profiles/orchestrator/parts/48-neutral.md` and `48b-neutral.md`).

The text defines only the clause half of the answer. Before the merge, the Finish was its own confirmation (`## Work packages`, "Each is confirmed for that operation"), so a user who had just marked a clause as failing could still decline it. Now:
- no option in the question declines the Finish. The shape in `## How you ask the user anything` is a numbered option list, and an answer marking no clause reads as both "all hold" and "finish";
- nothing says whether a clause marked "does not hold" stops the Finish. The only consequence stated is "Carry any clause the user says does not hold into the closure note", which implies the status write still goes ahead;
- the events say nothing about a declined Finish. `gate_response` is written "one per clause (`holds`/`does not hold`), from the one answer".

Ordinary mode only: under `autonomous` the clauses are not put (step 3) and the Finish is the field's (`## Work packages`).

The pin `hooks/lib/__tests__/closure-after-complete-plan-pin.test.ts` holds the sentences above, so the gap is pinned in place.
---
**Filed by:** reviewer, Kai Stalmann <ks@qantr.com>
**Cross-references:** `261214-2148-plan-pilot-defects-codec-interface-first.md` step 6; `261214-2148-who-judges-a-plans-stop-conditions-and-what-does-built-but-unclosed-work-say-about-itself.md` (who judges a clause stays open there, and this issue does not touch it); `260817-1613_*_does-a-plan-stated-precondition-get-any-mechanism-or-is-it-read-by-a-human-or-not-at-all.md`

**Fix direction:** one sentence in step 3. It names the answer's second dimension as an explicit option, for example "a last option, *do not finish*", and states what a marked clause does without the agent judging it. Either the Finish proceeds and the clause goes into the note, or the Finish waits. Which of the two is a user call, if the plan did not already intend one. Keep the `Circle stop conditions` strings byte-identical.

**Acceptance:** the rendered `## Closing a work package` step 3 names the option that declines the Finish and the effect of a clause marked "does not hold" on the status write. The pin test asserts both sentences, and `cd catalog && npm test` and `cd hooks && npm test` exit 0 within the agents growth bound.

**Resolved:** fixed in `62357266`. The question ends with *do not finish*; a clause marked as not holding does not stop the Finish and goes into the closure note (orchestrator ruling under the autonomous mandate). Verified: catalog and hooks suites exit 0.
