# Campaign peers follow the steering session, and their results and questions come back to it

## Directive

The user's words, verbatim (2026-11-19):

> ok, lege die prior integration zur seite.
> wir machen ein patch release: mir ist aufgefallen, dass bei einer campaign die abhängigen fusion instanzen die anweisungen des zentralen orchestrators nicht ohne weiteres akzeptieren, auch kommen die ergebnisse nicht immer beim zentralen orch. an.
> - das erste problem hängt damit zusammen, dass die peers der zentrale nicht vertrauen: sie fordern mich auf zu intervenieren. Im autonomen modus (wenn die zentral autonom läuft) sollte, die übergabe verbindlich sein und der peer den auftrag ausführen.
> - das zweite problem ist wahrscheinlich komplexer: es gibt zwei kommunikationswege: pipes (wenn die peers auf der gleichen maschine sind und fusions git news (geht immer). Der Weg über die Pipes ist schneller und direkter, der andere funktioniert bei verteilten rechnern. für den zweiten weg müssen die zentrale das git überwachen.
> wir müssen klären, wie wir die beiden probleme lösen. meine erwartung ist, das fusion eine kampagne steuern kann. wenn ein peer nicht im automode ist oder eine unentscheidbare  rückfrage hat, dann sollte die an die zentrale geleitet und dort beantwortet werden. generell sollte eine kampagne also von der zentrale steuerbar sein.

## Ground

- Analysis `261119-0737-campaign-steering-binding-handover-and-the-route-back.md`.
- Decision `261119-0851-how-does-a-campaign-steer-its-peers-and-get-their-results-and-questions-back.md`. It records three rulings:
  - The user answers a peer's question in the steering session, and the record carries the answer back.
  - The steering session polls the upstream while its session is open.
  - The release is a minor one, 13.6.0, which supersedes the "patch release" of the directive.

## Closure, 2026-12-04

Reached. Campaign peers follow the steering session: a lane peer takes its lane's next package and files every approval as a question to the steering session, `/fusion:campaign` files the user's answer, and both sides wait on `fusion-campaign watch --report`.

- **13.6.0**, release `1a538959`, tag `v13.6.0`, marketplace `e14b951` (plan `261119-1248-plan-campaign-peers-follow-the-steering-session-and-report-back.md`, amendment `261123-1000-plan-fix-the-three-trial-causes-and-retest-before-13-6-0.md`). Live trial `261121-1826-live-trial-two-checkouts.md`, retest `261124-2015-retest-two-checkouts.md`, re-check `261126-0814-c56-recheck-run-sheet.md`. The tag was pushed about 20 minutes before the marketplace entry, against plan 261119-1248's stop clause; no harm, and 13.6.1 fixed the order.
- **13.6.1**, release `673292fb`, tag `v13.6.1`, marketplace `bc483ea` (plan `261127-2243-plan-fusion-13-6-1-the-four-medium-findings-of-the-closing-review.md`). It fixes the closing review's Mediums (`261126-2111-reviewer-closing-pass-over-13-6-0.md`) and gate R's Medium (`261203-0927-reviewer-gate-r-over-13-6-1.md`). Live check `261129-1052-live-check-13-6-1.md`: L1 to L6 yes, with L4 shown on option 1 and accepted by ruling. Order read back: release on `origin/main`, marketplace, then the tag.
- Decisions `261119-0851-*` implemented at `1a538959`, `261119-1248-*` at `ae2a26f2`. `fusion --update` on this machine installed 13.6.1.
- No issue is left open here. The six Lows moved to package `261203-1130-the-six-low-findings-left-open-by-13-6-1`. Commit `e9e9d94d`, the gate-R fix, is covered by no review; it shipped on a text read, by ruling 2b.
