# Fix the eight fusion defects the fusion-versus-plain pilot made visible, the record codec's interface first

## Directive

The pilot comparing fusion 13.5.1 against plain Claude Code (`foreign:F11-fusion-vs-claude:261214-2048-fusion-change-requests-from-the-pilot.md`, at `/System/Volumes/Data/Projects/productive/F11-fusion-vs-claude/fusion-workbench/shared/analyses/`) ranks fourteen change requests. This item takes the eight it classes as defects: rank 2 (agents do not know the request shapes of the record codec: 410 interface-discovery calls, 63 refusals), rank 6 (finished work left recorded as unfinished at session end), rank 8 (mode inheritance across sessions undefined), rank 10 (setup leaves per-checkout state untracked and uncommitted), rank 11 (records `fusion-write` writes are left out of the staging list), rank 12 (`fusion-tmp path` fails from inside its own scratch directory), rank 13 (the temp-directory hook judges command text, not the resolved path, and the deny rule blocks what the advisory permits), rank 14 (the planner writes a citation form fusion's own hook calls retired). Rank 2 is worked first.

Each defect is first checked against 13.6.1, since the pilot measured 13.5.1; one already fixed is recorded as such and not worked. Where a recommendation's fix would change a recorded ruling (rank 6's proposal that the agent judge the stop conditions itself; the review-at-closure ruling that rank 8's per-item split touches), the defect part is fixed and the ruling part is filed as an open decision for the user, not implemented.

Reached when every one of the eight is either fixed with a test that fails before the fix, recorded as already fixed at 13.6.1, or split into a fixed defect part and an open decision; and `npm test` passes.

User's words, 261214: "2, dann 3, 4" — option 2 of the offered list being "Mit den Fehlern anfangen und sie als ein Vorhaben planen und umsetzen", option 3 the codec interface (rank 2) first, option 4 a later discussion of the small-task path.

User's words, 261214, at plan approval: "führe die fehlerkorrekturen kannst du autonom durchführen, nimmt im zweifelsfall den consultant zur hilfe"

## Closure

Closed `done` (outcome `completed`) on 261215, the finish confirmed by `mode` `autonomous` once the bound plan was complete. Commits 87ad7acc..3ce5cec1: 74354ea3 (steps 1-2, rank 2), 2781d4f9 (steps 3-4, ranks 12 and 13), b6a26f2e (steps 5-7, ranks 11, 6/8 and 14), 3ce5cec1 (13.6.2), with the event-log commits between them. No defect was already fixed at 13.6.1. Ranks 8 and 10 had no separable defect part; they, and the ruling parts of ranks 6, 11 and 13, stand as the five open decisions of this package.

Closing review `261215-0005-reviewer-closing-review-pilot-defects-codec-interface-first.md`, range 87ad7acc..bf5bf302, Not-opened none, verdict revise. Three medium follow-on issues: `261214-2359-record-path-decides-workbench-containment-lexically.md`, `261214-2359-record-path-copies-the-pair-grammar-and-misses-the-evidence-pair.md`, `261214-2359-the-one-closing-question-has-no-way-to-decline-the-finish.md`. A `succeeded` edge on this item stays unmet.

The plan's stop conditions were not put to the user (`mode` `autonomous`), carried here verbatim, none judged:

1. Steps 1 to 8 are `done`, and `cd catalog && npm test`, `cd codec && npm test` and `cd hooks && npm test` each exit 0 at the commit that carries step 8.
2. The five decisions this plan filed are open in this package's decision store, and none of their options is implemented.
3. `.claude-plugin/plugin.json` reads 13.6.2.
4. The closing review pass over this package's range has run before any tag of 13.6.2 is pushed.

13.6.2 is not tagged. The changes reach a session only after a release and `fusion --update`; this session ran on the installed 13.6.1 and called the work tree's helpers by path.
