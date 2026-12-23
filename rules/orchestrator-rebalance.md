# Orchestrator: after a reconciliation that is not coherent

**Provenance:** `260827-1210_*_do-the-rare-orchestrator-flows-stay-in-every-sessions-context.md`

Read when a reconciliation the user started came back with anything but `coherent`, or with the recommendation `state brief` (`rules/orchestrator-roles.md` `## Reconciliation`). Nothing else leads here.

### Rebalance approval

Put two questions to the user, one after the other, in plain words. Show every option each time, whatever the auditor recommended; say what each one rules out, and name the recommended one with its reason.

**Question 1: is the goal still right?**

- **Change the goal** (Revise Brief). What we aimed at was wrong or was never stated. Settle the new goal with the user as in `rules/orchestrator-roles.md` `## Planning`, with the drift as evidence. Work and records stay untouched until it exists.
- **Stop here** (Accept Bounded Closure). The goal cannot be reached as stated, and what was learned is the result. Close the package as in `rules/orchestrator-packages.md` `## Closing a work package`, dropped, with class `bounded`; its text says what was learned. Do not reconcile again.
- **Keep the goal** (Keep it). Go to question 2.

**Question 2: what has to change on the way there?**

- **Try again** (Revise Artefact). The work is not where it should be. Name one next task from the auditor's findings and do it. The basis is not questioned.
- **Change the basis** (Revise Evidence base). Something we relied on was wrong. Ask whether to record a new decision, filed in `$OUT_DECISION`, or to replace an implemented one, found across every path in `$SCAN_DECISIONS`. To replace one, file the new decision citing it, append `Superseded by: <new one> — <reason>` to the old text, and send `transition --to superseded --superseded-by`. The old file stays where it is. Then resume where you were.

#### Rebalance bounding

- A new reconciliation starts at question 1 again. An earlier answer is an input, not a reason to hide an option.
- The goal is changed at most once per session. The second time, say that two changes did not converge and close the package with that reason. Stating a goal where there was none does not count.
- Nothing else is counted. How often to try again is the user's to decide.
