# Implementation Plan: the eight pilot defects, the record codec's interface first

**Date:** 2026-12-14
**Spec:** none. Planned from the package brief `261214-2140-pilot-defects-codec-interface-first.md` and the pilot analysis `foreign:F11-fusion-vs-claude:261214-2048-fusion-change-requests-from-the-pilot.md` (section 2.1, F1 to F10, and the Recommendations table).
**Decidability:** Each fix answers a question from inputs its mechanism holds. (1) Which control file does a given path argument name? This is decided on disk: a control path is taken as given, a narrative's pair partner is its sibling `.record.json` or its container's `package.json`, and a storeless basename goes through the conventions' one workbench-wide lookup. When there is no match, or more than one, the helper refuses and names the matches; it never guesses. (2) Does a bare `mktemp` land in the system temp directory? This is decided from the platform and the `TMPDIR` the hook inherits. BSD `mktemp` (darwin) ignores `TMPDIR` when given no template (re-measured 2026-12-14, macOS 27.2: `TMPDIR=~/.fusion-tmp/… mktemp -d` created `/var/folders/…/T/tmp.4nuUTordbf`). GNU `mktemp` honours it (the pilot on Linux, `/home/pilot/.fusion-tmp/tmp.Tq6iEdb5pn`). One residual: under a sandbox, Bash's `TMPDIR` is replaced and the hook cannot see the replacement. On Linux with a sandbox the advisory then stays silent where it should speak. It is an advisory, and the residual is named in the code. (3) Which workbench does a command run from inside `~/.fusion-tmp/<id>/` belong to? This is decided by the `.origin` file that `fusion-tmp path` writes there. (4) Is a package's plan complete? This is decided from the bound plan's step states through `show`. Whether the work *is finished* stays the user's to say, or under `mode` `autonomous` the field's (`260922-1028_*_which-gates-does-the-autonomous-mode-answer-beyond-the-plan-the-claim-and-the-finish.md`).

## Directive

Fix the defect part of ranks 2, 6, 8, 10, 11, 12, 13 and 14 (F1, F3, F4, F6, F7, F8, F9, F10), rank 2 first. Each item is either fixed with a test that fails before the fix, or split, with its ruling part filed as an open decision and not implemented. Ranks 1, 3, 4, 5, 7 and 9 are out of scope.

## Current State

**None of the eight is fixed at 13.6.1.** No commit in `v13.5.1..HEAD` touches `bin/fusion-record`, `bin/fusion-write`, `bin/fusion-workbench-root`, `bin/fusion-tmp`, `hooks/write.ts`, `hooks/lib/record-write.ts`, `hooks/lib/temp-paths.ts`, `hooks/tracker.ts`, `hooks/lib/citation-form.ts`, `hooks/lib/staging-drift.ts`, `skills/setup/SKILL.md`, `agents/implementation-planner.md` or `rules/fusion-workbench-conventions.md` (`git diff --stat v13.5.1 HEAD` over those paths lists only `codec/src/__tests__/prior-status.test.ts`). The `agents/orchestrator.md` diff over that range is campaign-lane text and leaves Step 4, Step 5, `## Closing a work package` and `## Staging check` as the pilot read them.

| Rank / fault | Finding at 13.6.1 | Verdict |
|---|---|---|
| 2 / F1 | `bin/fusion-record` takes only JSON on stdin. The `show` shape (`{"op":"show","record":{"path":<control path>}}`, `codec/schemas/protocol.schema.json` `$defs/record_selector`) appears only in that helper's header. Prompts say "`show` its `package.json`" and "one `list`" with no runnable form, except `agents/orchestrator.md` Setup step 5 (`echo '{"op":"list"}' \| …`). `fusion-write --record` sends the path verbatim to `show` (`hooks/lib/record-write.ts`, `shown`), so a narrative `.md` is refused ("the codec refused show of …", the 4 pilot refusals). | fix: steps 1, 2 |
| 6 / F3 | `## Closing a work package` runs only "when the item … is being finished", and "The user says when an item is done". Nothing names closure as the next step once the plan is complete, and the Finish confirmation and the clause read-back are separate stops. | defect part: step 6; ruling part: decision 1 |
| 8 / F4 | Mode is per item, written on the user's word at that item's filing or claim (`rules/fusion-workbench-conventions.md` `## Work packages`). A brief arriving under a held claim goes into that item. | the behaviour is the ruling; no separable defect part. Decision 2. Step 6 lowers its cost |
| 10 / F6 | Setup writes no `.gitignore` line and commits nothing. `/fusion:check gitignore` reports and does not repair. | the behaviour is the ruling (`260825-1030_*`); no separable defect part. Decision 3 |
| 11 / F7 | `fusion-write` already prints `path=` per control file. The orchestrator reads the staging check before its commit (Step 4 item 7 runs with the `git diff --cached` read that item 5 places before the lock), but `## Staging check` sends its `record` rows to "the next commit's staging list". | defect part: step 5; ruling part: decision 4 |
| 12 / F8 | `bin/fusion-tmp` calls `fusion-workbench-root`, which walks up from `pwd` only, so it exits 1 inside `~/.fusion-tmp/<id>/…` although that directory's `.origin` names the root. | fix: step 3 |
| 13 / F9 | `systemTempMentions` reports every bare `mktemp` on the claim that `mktemp` "ignores `TMPDIR`", which is true only of BSD `mktemp`. The deny and the absence of a throttle are stated designs. | defect part: step 4; ruling part: decision 5 |
| 14 / F10 | The planner wrote a store-prefixed record path inside a verification command. The write-time hook caught it and the planner repaired it with `find -name` (pilot plan line 228). The conventions give the lookup (`## Filename Patterns`, "one workbench-wide lookup"); the planner's step-format notes do not. | fix: step 7 |

**Bounds, measured 2026-12-14 from `hooks/lib/__tests__/fixtures/*.golden` against the baselines** (inference: computed off the goldens, not printed by the suite):

| Bound | Margin |
|---|---|
| `agents/*.md` surface | 953 bytes |
| `skills/*/SKILL.md` surface | 1 584 bytes (this plan spends none) |
| hook-test lines | 237 lines |
| dispatch path, tightest (`reviewer`) | 2 841 bytes. Every byte added to `rules/fusion-workbench-conventions.md` is charged to all eleven paths |

`agents/` and `skills/` are rendered. Edit `catalog/profiles/<id>/parts/` and run `cd catalog && npm run render -- claude`. A `*-neutral.md` part also renders into the Prior bundle.

## Approach

One resolver, `hooks/lib/record-path.ts`, turns any path argument into a control path: a control path, a narrative path (relative or absolute), or a storeless basename. Two callers use it. The first is `bin/fusion-record`'s new positional form, `fusion-record show <path>` and `fusion-record list [<scope>]`, which builds the JSON request through a small entry in `hooks/dist/`. The second is `fusion-write`'s path flags. The codec's protocol stays as it is. That protocol is the contract Prior qualified, and the positional form is Claude-side sugar over it. The prompts then cite one short form instead of a JSON shape, and the existing "`show` its `package.json`" phrasing becomes literally runnable. So the request shapes reach the agents with the least prompt growth.

The other fixes each touch one place. The planner's citation note (step 7) points at the lookup, and at the new basename form of step 1.

## Implementation Steps

1. **`fusion-record show|list` and path resolution in both helpers (rank 2, code)**
   - Executor: code-implementer
   - Files: `hooks/lib/record-path.ts` (new), `hooks/record-args.ts` (new entry), `hooks/lib/record-write.ts`, `bin/fusion-record`, `bin/fusion-write` (header only), `hooks/dist/` (rebuilt), `codec/src/__tests__/round-trip-cli.test.ts`, `hooks/lib/__tests__/record-write.test.ts`
   - Changes:
     - `record-path.ts` exports `controlPathOf(workbench, arg)`. An absolute path under the workbench is made relative. A path matching `record_selector`'s pattern is returned as given. A `<stem>.md` resolves to `<stem>.record.json` beside it, or to `package.json` when the file is its container's narrative. A bare basename (no `/`, `_*_` allowed) goes through the conventions' lookup over the workbench, skipping `archive/migrations/*/originals/`. No match, or more than one, returns an error naming the candidates.
     - `record-args.ts` turns `show <path>` and `list [<scope>]` into the request JSON on stdout. It exits 2 with the resolver's error on stderr.
     - `bin/fusion-record`: when `$1` is `show` or `list`, run that entry and pipe its output to the bundle. Exit 3 when `hooks/dist` is missing, as `bin/fusion-tmp` does. Stdin and `--file` keep working unchanged. The header gains two usage lines.
     - `record-write.ts` `parseFlags` passes `--record`, `--plan`, `--evidence` and the path half of `--on` through `controlPathOf`.
   - Test, red before the fix: in `round-trip-cli.test.ts`, the wrapper answers `ok:true` to `show <narrative .md>`, to `show <basename>` and to `list <store>` (today exit 2, unknown argument). In `record-write.test.ts`, a `transition --record <narrative .md>` lands (today `unread`, "the codec refused show of …"). At most 40 hook-test lines.
   - Dependencies: none

2. **Prompts and the always-on rule cite the short form (rank 2, text)**
   - Executor: code-implementer
   - Files: `rules/fusion-workbench-conventions.md` (`## Marker globs`), `catalog/profiles/orchestrator/parts/07-claude.md`, `catalog/profiles/skill-archive/parts/39-claude.md`, any other `*-claude.md` part that `grep -l '"op":"\(show\|list\)"'` finds, the rendered `agents/` and `skills/`, `hooks/lib/__tests__/` (one new lint test)
   - Changes: `## Marker globs` names the two forms once, `"$FUSION_PLUGIN_ROOT/bin/fusion-record" list [<store>]` and `… show <control or narrative path, or basename>`. That sentence replaces "`bin/fusion-record`'s `list`, optionally scoped to a store, … and `show` one record's control data", with a net growth of 80 bytes at most. The `echo '{"op":"list"}' |` sites become `… fusion-record list`. `*-prior.md` parts are not touched: Prior spawns the bundle, not the wrapper. Regenerate the rules and surface goldens.
   - Test, red before the fix: a lint that no file in `agents/`, `skills/` or `rules/` pipes a `{"op":"show"…}` or `{"op":"list"…}` literal into `fusion-record`. Today it fails on `agents/orchestrator.md` Setup step 5. At most 20 lines.
   - Dependencies: step 1

3. **`fusion-workbench-root` resolves from inside the checkout's scratch directory (rank 12)**
   - Executor: code-implementer
   - Files: `bin/fusion-workbench-root`, `hooks/lib/__tests__/fusion-tmp.test.ts`
   - Changes: only when the walk-up finds nothing, and `pwd -P` lies under `$HOME/.fusion-tmp/<8 hex>/`, read that directory's `.origin`. Print it when it holds `fusion-workbench/.fusion-setup`; otherwise exit 1 as today. `hooks/lib/workbench-root.ts` is not changed, so hooks stay silent there. Every helper that calls `fusion-workbench-root` (`fusion-tmp`, `fusion-record`, `fusion-paths`) gains the fallback with no edit of its own. The header states the fallback and that it creates nothing.
   - Test, red before the fix: `fusion-tmp path` run with its cwd in a subdirectory of the scratch directory prints that directory and exits 0. Today it exits 1, "no fusion workbench above". At most 25 lines.
   - Dependencies: none

4. **The bare-`mktemp` advisory only where `mktemp` ignores `TMPDIR` (rank 13, defect part)**
   - Executor: code-implementer
   - Files: `hooks/lib/temp-paths.ts`, `hooks/tracker.ts` (call site and header 0d), `hooks/dist/`, `hooks/lib/__tests__/temp-paths.test.ts`
   - Changes: `systemTempMentions` takes the platform and `TMPDIR` as parameters. A bare `mktemp` is reported unless the platform is not `darwin` and `TMPDIR` resolves under `~/.fusion-tmp`. Correct the `bareMktemp` comment, which now states BSD only, and name the sandbox residual. Literal paths are unchanged.
   - Test, red before the fix: `mktemp -d` with platform `linux` and `TMPDIR` under `~/.fusion-tmp` yields no mention. With platform `darwin` it still does. At most 20 lines.
   - Dependencies: none

5. **The pre-commit staging read feeds this commit (rank 11, defect part)**
   - Executor: code-implementer
   - Files: `catalog/profiles/orchestrator/parts/37-claude.md` (Step 4 items 4 and 7), `catalog/profiles/orchestrator/parts/55-claude.md` (`## Staging check`), the rendered `agents/orchestrator.md`, `hooks/lib/__tests__/` (one pin)
   - Changes: item 4 takes the staging check's `record` rows (a `PAIR-SPLIT` row included) into this commit's list, written out absolute. Item 7's read moves into item 4. `## Staging check` drops "next commit's staging list" for "this commit's list" and keeps the end-of-session run. Net growth of the orchestrator text: 60 bytes at most. The shape rule is unchanged: every path is still one the orchestrator wrote out.
   - Test, red before the fix: a pin that Step 4 item 4 names `fusion-staging-drift`, and that `## Staging check` no longer says "next commit". At most 15 lines.
   - Dependencies: none

6. **Closure follows a complete plan, in one question (rank 6 and rank 8, defect part)**
   - Executor: code-implementer
   - Files: `catalog/profiles/orchestrator/parts/38-neutral.md` (Step 5), `catalog/profiles/orchestrator/parts/48-neutral.md` (`## Closing a work package`), the rendered `agents/orchestrator.md` and the Prior render, `hooks/lib/__tests__/` (one pin)
   - Changes:
     - Step 5: when every step of the held item's bound plan is `done` (one `show`), the named next step is closing that item. Ordinary mode offers it in the Step 5 question. Under `mode` `autonomous`, where the field already confirms the finish of a complete plan, `## Closing a work package` runs.
     - `## Closing a work package`: the user's Finish confirmation and step 3's clause read-back are put as one question. The fixed `Circle stop conditions` log strings stay unchanged. "The user says when an item is done" gains "or, under `autonomous`, the field once the plan is complete", citing `260922-1028_*`.
     - Net growth: 250 bytes at most, cut inside the same parts where possible.
   - Test, red before the fix: a pin on the two Step 5 clauses and on the single closing question. At most 25 lines.
   - Dependencies: none

7. **The planner reaches a record by its basename in commands (rank 14)**
   - Executor: code-implementer
   - Files: the `implementation-planner` part that holds the step-format note after `## Implementation Steps` in the plan template (a `*-claude.md` part next to `20-neutral.md`), the rendered `agents/implementation-planner.md`, `hooks/lib/__tests__/` (one pin)
   - Changes: one sentence. A step's verification command names a record by its storeless basename, through `fusion-record show <basename>` or `find "$WORKBENCH" -name '<basename>'`, never by a store path, which the write-time check reports as `store-prefixed` even inside a fence. 160 bytes at most.
   - Test, red before the fix: a pin that the rendered planner prompt carries that sentence. At most 10 lines.
   - Dependencies: step 1

8. **Version 13.6.2 and the whole suite**
   - Executor: code-implementer
   - Files: `.claude-plugin/plugin.json`
   - Changes: `version` 13.6.1 → 13.6.2. Release surfaces (tag, help update topic, marketplace) are not part of this plan.
   - Test: `cd catalog && npm test`, `cd codec && npm test`, `cd hooks && npm test`, all exit 0. When a growth bound goes red, the fix is a cut, never a baseline or head-room edit.
   - Dependencies: steps 1 to 7

## Where this work stops

- Steps 1 to 8 are `done`, and `cd catalog && npm test`, `cd codec && npm test` and `cd hooks && npm test` each exit 0 at the commit that carries step 8.
- The five decisions this plan filed are open in this package's decision store, and none of their options is implemented.
- `.claude-plugin/plugin.json` reads 13.6.2.
- The closing review pass over this package's range has run before any tag of 13.6.2 is pushed.

## Testing Strategy

Each fix step adds one test that fails on 13.6.1. The test sits where the mechanism's tests already sit: wrapper round-trips in `codec/src/__tests__/round-trip-cli.test.ts`, hook and helper behaviour and prompt pins in `hooks/lib/__tests__/`. Hook-test lines across the plan: 155 at most, against a margin of 237.

## Risks & Mitigations

| Risk | Mitigation |
|---|---|
| A basename resolves to more than one record. | The resolver refuses and names every match. It never picks one. |
| `agents/` growth exceeds 953 bytes across steps 2, 5, 6 and 7. | Each step states its ceiling (step 2 ≤ 0 net in `agents/`, 5 ≤ 60, 6 ≤ 250, 7 ≤ 160). When a step overruns, cut inside the same part. |
| The neutral-part edits in step 6 read wrongly on Prior. | `cd catalog && npm test` renders both hosts. Ask the user before an edit that only fits Claude. |
| The workbench-root fallback finds a stale `.origin`. | It is used only when it holds the setup marker, and only after the walk-up has failed. |

## Open Questions

- [ ] Rank 6, ruling part: `261214-2148-who-judges-a-plans-stop-conditions-and-what-does-built-but-unclosed-work-say-about-itself.md`
- [ ] Rank 8: `261214-2148-does-a-mode-reach-beyond-its-package-and-does-a-held-claim-absorb-a-new-brief.md`
- [ ] Rank 10: `261214-2148-does-setup-write-ignore-lines-for-per-checkout-state-and-commit-its-own-files.md`
- [ ] Rank 11, ruling part: `261214-2148-may-a-helper-stage-the-control-file-beside-a-narrative-the-caller-named.md`
- [ ] Rank 13, ruling part: `261214-2148-does-the-system-temp-deny-stay-and-does-the-temp-advisory-repeat.md`
