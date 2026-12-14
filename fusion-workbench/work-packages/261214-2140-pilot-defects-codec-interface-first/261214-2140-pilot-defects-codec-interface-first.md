# Fix the eight fusion defects the fusion-versus-plain pilot made visible, the record codec's interface first

## Directive

The pilot comparing fusion 13.5.1 against plain Claude Code (`foreign:F11-fusion-vs-claude:261214-2048-fusion-change-requests-from-the-pilot.md`, at `/System/Volumes/Data/Projects/productive/F11-fusion-vs-claude/fusion-workbench/shared/analyses/`) ranks fourteen change requests. This item takes the eight it classes as defects: rank 2 (agents do not know the request shapes of the record codec: 410 interface-discovery calls, 63 refusals), rank 6 (finished work left recorded as unfinished at session end), rank 8 (mode inheritance across sessions undefined), rank 10 (setup leaves per-checkout state untracked and uncommitted), rank 11 (records `fusion-write` writes are left out of the staging list), rank 12 (`fusion-tmp path` fails from inside its own scratch directory), rank 13 (the temp-directory hook judges command text, not the resolved path, and the deny rule blocks what the advisory permits), rank 14 (the planner writes a citation form fusion's own hook calls retired). Rank 2 is worked first.

Each defect is first checked against 13.6.1, since the pilot measured 13.5.1; one already fixed is recorded as such and not worked. Where a recommendation's fix would change a recorded ruling (rank 6's proposal that the agent judge the stop conditions itself; the review-at-closure ruling that rank 8's per-item split touches), the defect part is fixed and the ruling part is filed as an open decision for the user, not implemented.

Reached when every one of the eight is either fixed with a test that fails before the fix, recorded as already fixed at 13.6.1, or split into a fixed defect part and an open decision; and `npm test` passes.

User's words, 261214: "2, dann 3, 4" — option 2 of the offered list being "Mit den Fehlern anfangen und sie als ein Vorhaben planen und umsetzen", option 3 the codec interface (rank 2) first, option 4 a later discussion of the small-task path.

User's words, 261214, at plan approval: "führe die fehlerkorrekturen kannst du autonom durchführen, nimmt im zweifelsfall den consultant zur hilfe"
