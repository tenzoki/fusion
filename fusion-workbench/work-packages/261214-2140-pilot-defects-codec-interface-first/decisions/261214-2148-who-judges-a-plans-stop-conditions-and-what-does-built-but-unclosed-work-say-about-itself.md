# Who judges a plan's stop conditions at closure, and what does a package whose plan is complete but not yet closed say about itself?

---
**Domain:** code
**Filed by:** implementation-planner, Kai Stalmann <ks@qantr.com>
**Cross-references:** `260817-1613_*_does-a-plan-stated-precondition-get-any-mechanism-or-is-it-read-by-a-human-or-not-at-all.md`; `foreign:F11-fusion-vs-claude:261214-2048-fusion-change-requests-from-the-pilot.md` (F3, rank 6); `agents/orchestrator.md` `## Closing a work package` step 3; plan `261214-2148-plan-pilot-defects-codec-interface-first.md` step 6

---

## Question

The pilot measured fusion 13.5.1. In 5 of its 6 B runs the last package was still `claimed` at the end of the run. On J2 Q7 ("Is the import finished?", key: yes) B answered correctly in 1 of 6 runs, A in 5 of 6, C in 3 of 6. The B answers cite the records: "still `claimed`, with no `## Closure` section", and "the plan's fifteen closing conditions were never put to the user". Rank 6 of the pilot's recommendations asks for three changes:

1. A status "built, closure pending" that answers "finished" truthfully.
2. The closing questions batched into one.
3. The stop-condition clauses judged by the agent against its evidence, with only a failing clause put to the user.

Plan step 6 fixes the part that changes no ruling. When the bound plan's steps are all `done`, the closure becomes the named next step, and the finish confirmation and the clause read-back go out as one question. Two questions are left for the user:

- (a) **Does a package get a state between `claimed` and `done`?** Package states live in `codec/contract/transitions.json`, which is shared with Prior. A new state therefore changes the contract both hosts run.
- (b) **May the agent judge the clauses?** Decision `260817-1613_*` chose option 2: a human answers each clause, and that human is the whole of the enforcement. That record reserves option 3 "if option 2 is measured and misses". The pilot is such a measurement, with one qualification: in its capped sessions the clauses were answered by a stand-in, which replied "Use your own judgement" (b2-B-F s3), not by a person.

## Options

1. **Keep both rulings.** No new state; the user judges every clause. Only plan step 6 lands. A package that ends a session built but unclosed stays `claimed`, and that is exactly what the pilot's readers read.
2. **(a) yes, (b) no.** A package state `built` (plan complete, closure pending) is proposed to Prior as a contract change. The user still judges every clause.
3. **(a) no, (b) yes.** Option 3 of `260817-1613_*` is invoked. The orchestrator judges each clause against evidence it cites (a test result, a file, a commit) and puts to the user only the clauses it cannot show to hold. The `Circle stop conditions` log strings stay unchanged so the measurement corpus stays one corpus.
4. **(a) yes, (b) yes.** Options 2 and 3 together.

## Constraints

- A new package state reaches Prior's host. `261115-2310-how-does-the-prior-request-log-stop-growing-once-request-82-is-answered.md` governs how such a request is filed now.
- Under `mode` `autonomous` the clauses are already not put to anyone (`agents/orchestrator.md` `## Human approval rules`), so (b) concerns ordinary mode only.

## Recommendation

None. The pilot's evidence for (b) comes from a stand-in, not from a person, and (a) is a contract change that belongs with the design ranks held for the later discussion.

---
Answered: 261214-2148-who-judges-a-plans-stop-conditions-and-what-does-built-but-unclosed-work-say-about-itself.md `## Options` — part (b) yes, as in option 3: the orchestrator judges each clause against cited evidence and puts only the clauses it cannot show to hold to the user; part (a) is deferred, not refused, in 261217-2205-does-a-package-get-a-state-between-claimed-and-done.md; ruled by user, Kai Stalmann <ks@qantr.com>

---
Implemented: `agents/orchestrator.md` `## Closing a work package` step 3 — in ordinary mode the orchestrator judges each stop-condition clause against cited evidence and puts only the rest to the user (part (b) of option 3)
