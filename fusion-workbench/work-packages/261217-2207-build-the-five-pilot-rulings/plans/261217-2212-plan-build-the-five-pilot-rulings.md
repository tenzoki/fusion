# Implementation Plan: the five rulings on the pilot's open questions

**Date:** 2026-12-17
**Spec:** none. Planned from the package brief `261217-2207-build-the-five-pilot-rulings.md` and the five answered records it names.
**Decidability:** Each mechanism answers a question from inputs it holds. (1) Was this mention already named in this session? Decided by the hook payload's `session_id` and a throttle record. (2) Which half of a pair does this commit leave out? Decided only inside `git commit`, after the held command has staged: a `pre-commit` hook reads the index and `git status`. From the command's text the question is undecidable, so the helper never reads that text. (3) Does an ignore rule cover this class L entry? Decided by `git check-ignore --no-index`. (4) Did the user state a mode? Not mechanically decidable. The orchestrator reads it from the user's own sentence, and the copied sentence is the evidence. (5) Does a stop condition hold? Not decidable from the clause's text. The mechanism therefore asks a narrower question, "can I cite evidence read in this step that shows it holds?", and every clause without such evidence goes to the user.

## Directive

Build the five rulings as worded in the `Answered:` lines of these records, correct every shipped statement of the earlier behaviour, and cover each behaviour with a test:

1. `261214-2148-does-the-system-temp-deny-stay-and-does-the-temp-advisory-repeat.md`, option 2
2. `261214-2148-may-a-helper-stage-the-control-file-beside-a-narrative-the-caller-named.md`, option 2
3. `261214-2148-does-setup-write-ignore-lines-for-per-checkout-state-and-commit-its-own-files.md`, option 2
4. `261214-2148-does-a-mode-reach-beyond-its-package-and-does-a-held-claim-absorb-a-new-brief.md`, option 2
5. `261214-2148-who-judges-a-plans-stop-conditions-and-what-does-built-but-unclosed-work-say-about-itself.md`, option 3, part (b)

Out of scope: the two deferred questions `261217-2202-does-a-held-claim-absorb-a-new-brief.md` and `261217-2205-does-a-package-get-a-state-between-claimed-and-done.md`, and a release or version bump.

## Current State

Read at `899832e7`.

| Ruling | What stands today |
|---|---|
| 1 | `observeTempPathsForModel` in `hooks/tracker.ts` (job 0d) returns the sentence on every mention. The header says "no event row and no throttle". The three measurements beside it already throttle through `hooks/lib/guard-state-file.ts`. |
| 2 | `with` runs the held command whole, and that command stages **and** commits, so the helper has no turn between the two. `markSplitPairs` in `hooks/lib/staging-drift.ts` already knows the pair grammar through `isControlFile` and `narrativeOf` in `hooks/lib/stores.ts`. 13.6.2 made the orchestrator's staging read feed its own commit. |
| 3 | Setup writes neither root file itself. It runs the due selectors of `skills/check/SKILL.md`, and the union line of `.gitattributes` is written by the selector `gitattributes`. The selector `gitignore` reports an uncovered class L entry, repairs `.checkout-id` alone, and does nothing at all where `fusion-workbench/` is untracked. |
| 4 | `agents/orchestrator.md` `## Work packages` and `rules/fusion-workbench-conventions.md` `## Work packages` tie `autonomous` to the turn of one filing or claim. |
| 5 | `## Closing a work package` step 3 puts every clause to the user and says "You do not parse the clauses, judge them". The approval table says a human answering them "is the whole of the enforcement". |

`agents/` and `skills/` are rendered. Edit the part under `catalog/profiles/<id>/parts/`, then run `cd catalog && npm run render -- claude`. `*-neutral.md` parts also reach the Prior render.

### Head-room, measured at `899832e7`

Computed from the files and the baselines, not printed by the suite.

| Bound | Margin |
|---|---|
| dispatch path `reviewer` | **0 bytes** |
| dispatch path `orchestrator` (its prompt, `rules/commit-lock.md`, the always-on rules, `CLAUDE.md`) | **25 bytes** |
| dispatch path `implementation-planner` | 343 bytes |
| the other dispatch paths | 367 (`policy-curator`) to 1 291 (`consultant`) bytes |
| `agents/*.md` surface | 539 bytes |
| `skills/*/SKILL.md` surface | 1 091 bytes |
| hook-test lines | 118 lines |

Two consequences bind every step. `rules/fusion-workbench-conventions.md` is on all eleven paths, so **an edit to it nets 0 bytes or less within its own step**. The orchestrator's text must be paid for by cuts in the same prompt, and step 3 makes them before steps 5 and 6 spend them.

| Step | orchestrator path | always-on rule | `skills/` | hook-test lines |
|---|---|---|---|---|
| 1 | 0 | 0 | 0 | +22 |
| 2 | 0 | 0 | 0 | +38 |
| 3 | -600 or lower | 0 | 0 | +3 |
| 4 | 0 | ≤ 0 | +200 | +22 |
| 5 | +430 | ≤ 0 | +150 | +15 |
| 6 | +170 | ≤ 0 | 0 | +10 |
| **Sum** | **≤ 0** (margin 25) | **≤ 0** (margin 0) | **+350** (margin 1 091) | **+110** (margin 118) |

The figures are ceilings. A step that overruns cuts inside its own files. No step edits a baseline or a head-room constant, and none needs a raise. `hooks/*.ts`, `hooks/lib/*.ts`, `bin/`, `docs/`, the READMEs and `rules/workbench-tracking.md` (emitted to no agent) carry no bound.

## Approach

Each ruling extends the mechanism that already owns its subject; none adds a second one. The throttle joins the `loadGuardState` seam. The ignore lines join the selector Setup already runs. The mode and the clause judgement change the sentences that govern them.

Pair completion is the one with a feasibility question, and it was settled by experiment.

### Where the commit lock can act before the commit lands

`git commit` runs the `pre-commit` hook after the held command's `git add` and reads the index again afterwards. `with` can point git at a hook of its own for the held region only, through `GIT_CONFIG_COUNT`, `GIT_CONFIG_KEY_<n>=core.hooksPath` and `GIT_CONFIG_VALUE_<n>`, which changes no configuration file.

```mermaid
sequenceDiagram
    participant C as Caller
    participant L as fusion-commit-lock with
    participant G as git commit
    participant H as fusion pre-commit wrapper
    participant P as Project's own hook
    C->>L: held command (stage and commit)
    L->>L: acquire, build temporary hook directory
    L->>G: run held command with core.hooksPath set
    G->>H: pre-commit, index already staged
    H->>H: ask fusion-staging-drift for the missing halves
    H->>G: git add each missing half, print its path
    H->>P: exec the project's pre-commit
    P-->>G: its exit code decides
    G-->>L: commit carries both halves
    L->>L: sync index entries, remove directory, release
```

Measured on 2026-12-17 with git 2.53.0 in a scratch repository under the directory `fusion-tmp path` prints:

- `git add a.md && git commit` landed `a.md` **and** the modified `a.record.json`. An unrelated untracked file stayed out.
- The project's own `pre-commit` and `commit-msg` hooks, set through a local `core.hooksPath`, still ran. `pre-commit` saw the completed index.
- `--amend`, `commit -a` and `git -c … commit` behaved the same, and so did a workbench below the git toplevel.
- `git commit -- <path>`, the form `skills/campaign/SKILL.md` uses, commits both halves but leaves the added half's entry in the real index stale (`MM`). `git reset -q HEAD -- <path>` after the commit clears it.

Rejected: appending paths to the held command's arguments (it predicts from text), amending afterwards (a new hash, and "never amend"), a second commit (the pair would travel in two), and a completion call inside each caller's command (`with` would then not do what the ruling says it does, and a caller that forgets it gets nothing).

### Where a ruling meets a limit

| Ruling | Limit | Form built |
|---|---|---|
| 1 | Child runs are expected to share the session's identifier (inference, not measured here), so a mention named to the orchestrator is not named again to its children. | "Once per session" as ruled; stated in the header. |
| 2 | The helper acts only where `git commit` runs `pre-commit`. `--no-verify`, a merge commit, git before 2.31, and a region that stages without committing get no completion. No shipped caller passes `--no-verify`. | As worded for every ordinary `git commit` in the region. The residuals go into the script's header; `pair-split` still reports them. |
| 2 | The ruling says "modified or untracked". A deleted half is neither, and adding a deletion is the `f38f37d` defect. | A deletion is never added, and a staged deletion completes nothing. |
| 3 | Setup runs a selector when it is due: no stamp in this checkout, another plugin version, or 30 days. | The lines land on the first Setup in a checkout and on the first after an update, exactly as the `.gitattributes` line does. |
| 4 | `ordinary` takes no `--source` in `bin/fusion-write`. | The sentence is copied for both values; only `autonomous` cites it. |
| 5 | Whether the orchestrator cites real evidence is prompt text, and no check can judge it. | The evidence is written into the log row and the closure note, where a reader can check it. |

## Implementation Steps

1. **The temp advisory names each mention once per session**
   - Executor: code-implementer
   - Files: `hooks/lib/temp-paths.ts`, `hooks/tracker.ts`, `hooks/lib/guard-state-file.ts` (header), `hooks/dist/` (rebuilt), `hooks/lib/__tests__/temp-paths.test.ts`, `rules/workbench-tracking.md`, `README-hooks.md`, `hooks/lib/__tests__/fixtures/surface-growth.golden`
   - Changes:
     - `temp-paths.ts` gains a throttle record `temp-mentions.json` on `loadGuardState` / `saveGuardState`, shaped `{"sessions": {"<session_id>": ["<mention>", …]}}`. A total coercion drops anything malformed. The eight most recently used sessions are kept, so the file stays bounded and two parallel sessions do not erase each other's entry.
     - `observeTempPathsForModel` names only the mentions this session has not been told of, and returns `null` when none is new. A payload with no `session_id` is not throttled. The write goes through `bestEffort`, so a failed write costs a repeat and never the sentence.
     - A mention is the string `systemTempMentions` returns. The deny entries, the event log and Prior's silence are unchanged.
     - Text: the job 0d paragraph in the tracker header; the `guard-state-file.ts` sentence listing the files on the seam; the list of `.guard-state/` files in `rules/workbench-tracking.md`; the `README-hooks.md` rows for `tracker.ts` and `lib/temp-paths.ts` and its `.guard-state/` diagram.
   - Acceptance: one test drives the real tracker. The same command twice in one session gives the sentence, then `{}`; a second command naming an old and a new path names only the new one; another `session_id` hears the first again. It fails before the change.
   - Dependencies: none

2. **`fusion-commit-lock with` completes a split pair inside the commit**
   - Executor: code-implementer
   - Files: `bin/fusion-commit-lock`, `hooks/lib/staging-drift.ts`, `hooks/staging-drift.ts`, `bin/fusion-staging-drift` (header), `hooks/dist/` (rebuilt), `hooks/lib/__tests__/fusion-commit-lock.test.ts`, `hooks/lib/__tests__/fixtures/surface-growth.golden`
   - Changes:
     - `staging-drift.ts` exports `missingHalves(rows)`, built on `narrativeOf`. It returns the other half of each staged pair when the staged half's index column is neither blank, `?` nor `D`, and the other half is `??` or modified in the working tree with a blank index column. A half that is itself staged and then modified again (`MM`) is left as the caller staged it. `fusion-staging-drift --missing-halves` prints the absolute paths, one per line, and stages nothing.
     - `with` creates a directory with `mktemp -d` (a helper's own scratch, removed before it exits, which `bin/fusion-tmp`'s scope split allows) and removes it in the existing trap. It holds one forwarding wrapper per executable hook in the project's hook directory (`git rev-parse --git-path hooks`, made absolute) and a `pre-commit` wrapper in any case. The three `GIT_CONFIG_*` variables are set for the held command alone, after any the caller already set.
     - Every wrapper first removes the injected variables, so git calls made by the project's hooks see the project's configuration. The `pre-commit` wrapper makes a relative `GIT_INDEX_FILE` absolute, acts only when the repository is the one the region began in, changes to the workbench root, adds each missing half with `git add -- <path>`, prints `fusion-commit-lock: pair completed, added <path>` on stderr, then `exec`s the project's hook by its original path. The project's exit code decides.
     - After a landed commit, `git reset -q HEAD -- <path>` for each added path, for the `git commit -- <path>` form.
     - Nothing here may cost the commit. With no git repository, no node or no compiled hooks, the held command runs as today and one stderr line says no pair was completed.
     - The script header states the mechanism, the residuals of the limit table, and `f38f37d` as the reason a deletion is never added. The headers of `staging-drift.ts` and `bin/fusion-staging-drift` keep "never stages" and name the one place that does.
   - Acceptance: four cases in `fusion-commit-lock.test.ts`, each driving the real script. (a) A held command staging only a narrative lands its modified control file too, prints that path and leaves an unrelated modified record and an untracked file out; the mirror case, an untracked narrative beside a staged control file, is in the same test. (b) A staged deletion or a deleted other half adds nothing. (c) The project's own `pre-commit` runs, sees the completed index, and its failure stops the commit. (d) `git commit -- <path>` leaves a clean status. (a) fails before the change.
   - Dependencies: none

3. **The texts that say nothing stages on the caller's behalf**
   - Executor: code-implementer
   - Files: `rules/commit-lock.md`, `catalog/profiles/orchestrator/parts/37-claude.md`, `catalog/profiles/orchestrator/parts/55-claude.md`, `agents/orchestrator.md` (rendered), `README-hooks.md`, `hooks/lib/__tests__/staging-check-this-commit-pin.test.ts`, `hooks/lib/__tests__/fixtures/surface-growth.golden`, `hooks/lib/__tests__/fixtures/rules-emission.golden`
   - Changes:
     - `rules/commit-lock.md`: one paragraph `### The lock completes a split pair` (what it adds, what it prints, what it never adds), at most 600 bytes. Paid for in the same file by deleting the paragraph about the second protocol removed on 2026-08-15 and the `### Cross-reference` section, both history.
     - Part 37, "A pair is two paths": the caller still lists both halves; the lock adds a half the list left out and prints it, and the orchestrator names each printed path to the user. The shape rule for every other path is unchanged.
     - Part 55, "What this is, honestly": the "second author" sentence gains its one exception, the missing half of a pair the caller staged.
     - The cuts that fund steps 5 and 6, all in part 55: shorten "Measured here" to the fact and its record, "The complete listing and the narrow alarm" to its conclusion, and "What runs whether or not you read this section" by its closing history of the write-path classifier.
     - `README-hooks.md`: the rows for `bin/fusion-commit-lock`, `bin/fusion-staging-drift` and `lib/staging-drift.ts`.
     - `/fusion:commit` and `/fusion:cleanup` need no edit: both commit through `with`, and "staged in the same split" stays true.
   - Acceptance: the pin asserts the exception sentence and that the shape rule's "no `-A`, no `-u`" text still stands. The orchestrator path falls by 600 bytes or more.
   - Dependencies: step 2

4. **Setup appends the class L ignore lines**
   - Executor: code-implementer
   - Files: `catalog/profiles/skill-check/parts/04-neutral.md`, `34b-claude.md`, `34b-prior.md` and `36-neutral.md` in the same directory, `catalog/profiles/skill-archive/parts/04-neutral.md`, `skills/check/SKILL.md` and `skills/archive/SKILL.md` (rendered), `rules/workbench-tracking.md`, `rules/fusion-workbench-conventions.md`, `README-agents.md`, `docs/fusion-intro.md`, `.gitignore` (comment only), `hooks/lib/__tests__/gitignore-class-l.test.ts` (new), both goldens
   - Changes:
     - The `gitignore` selector gains a loop that runs in any git work tree, whether or not the workbench is tracked. For `.session-marker`, `.checkout-id`, `.cadence-anchors`, `.check-stamps`, `monitor`, `.commit-lock/*`, `.json-state/*` and `.guard-state/*` it asks `git check-ignore -q --no-index`, with a file inside the directory as the probe for a `dir/*` entry. Where nothing covers the entry it appends `fusion-workbench/<entry>` to `./.gitignore`, after ending an unterminated last line, and prints the line it wrote. If the entry is still not ignored, a nested ignore file overrules it, and the loop says so.
     - Unchanged: the negation repair for R2 and R3 entries, and only in a work tree that tracks the workbench; the untracking of a tracked `.checkout-id`; the report, without repair, of any other tracked class L entry. The branch that only reported an uncovered entry goes. Nothing is committed and nothing is asked.
     - `skills/setup/SKILL.md` needs no edit: Step 1 performs this selector when it is due and its Done report carries what each check said.
     - Text: "fusion ships no `.gitignore` rule" in `rules/workbench-tracking.md`, the conventions file, the archive body and this repository's `.gitignore` becomes: tracking the workbench is the project's choice, and Setup writes ignore lines for class L alone. `rules/workbench-tracking.md` gains the paragraph that defines this, beside the one about the union driver.
     - **The two `260825-1030_*` records stay as they are.** Both are terminal, and a terminal record takes no later change. The later ruling names the half it reverses, and the selector's text cites it beside them: what is reversed is "reported and not repaired" for an uncovered class L entry. How a partial override is recorded in general is the open question `261004-1721_*_how-is-a-later-partial-override-of-a-decision-recorded.md`. This step neither answers it nor uses an annotation it has not settled.
   - Acceptance: one test lifts the block out of the rendered `skills/check/SKILL.md` with `extractBashBlock` and runs it in a scratch repository with an untracked workbench. Every entry the class L row of `rules/workbench-tracking.md` names is then ignored, read from that row as `staging-drift.test.ts` reads it, so an entry added there and missed here fails; a second run changes no byte; `fusion-workbench/` ignored as a whole gets no line; HEAD and the index are unchanged. It fails before the change. The loop was run in this form on 2026-12-17 under `bash` and `zsh` and met the untracked, whole-ignored, second-run and tracked-`monitor` cases.
   - Dependencies: none

5. **A mode stated in a session reaches each item filed or claimed later in it**
   - Executor: code-implementer
   - Files: `catalog/profiles/orchestrator/parts/46-neutral.md`, `catalog/profiles/skill-wp/parts/12-neutral.md`, `agents/orchestrator.md` and `skills/wp/SKILL.md` (rendered), `rules/fusion-workbench-conventions.md`, `docs/working-model.md`, `hooks/lib/__tests__/session-mode-pin.test.ts` (new), both goldens
   - Changes:
     - Part 46 replaces "`autonomous` is set only when the user asked for it, in the turn of the File or the Claim" with these rules:
       - A mode the user states for the session is held with their sentence verbatim. It applies from then on to every File, Claim and Take over of this session, and a later statement replaces it.
       - In the turn of that operation, and only after it has landed, the sentence is copied into the item's narrative and then `set-mode` runs: `autonomous` with `--source` citing that narrative, `ordinary` without a source.
       - **`ordinary` stated mid-session** ends the standing word. Items filed later stay at the default, and an item claimed later that carries `autonomous` is set to `ordinary`. It reaches the held item at once: in that turn the sentence is copied into its narrative, `set-mode --value ordinary` runs and the reply names the item and its new mode. Only the user's explicit word keeps it `autonomous`.
       - **It never reaches an item another checkout holds**, and it authorises no operation: the mode follows a claim and never stands in for the confirmation of one. In a campaign lane a next package still at `ordinary` is therefore asked about as before.
       - It is never read out of a brief's prose.
     - Part 12 of `skill-wp`: `autonomous` also applies when the user stated it earlier in this session, with that sentence kept in the directive.
     - The conventions file states the same in one clause and pays for it by cutting the explanatory clause "a field a separate bookkeeping step owns drifts from what the work is actually running on" in the `active_documents` paragraph.
     - `docs/working-model.md`: the `autonomous` paragraph.
   - Acceptance: a pin holds five sentences of the rendered orchestrator prompt (later items, the copied sentence, `ordinary` on a claimed item, `ordinary` on the held item at once with its name and mode in the reply, no reach to another checkout's item) and the one clause of the conventions file. The orchestrator path rises by at most 430 bytes over step 3; the held-item rule is about 12 bytes longer than the one it replaced and is paid inside part 46.
   - Dependencies: step 3

6. **The orchestrator judges each stop condition against evidence it cites**
   - Executor: code-implementer
   - Files: `catalog/profiles/orchestrator/parts/48b-neutral.md`, `40-neutral.md` and `58-neutral.md` in the same directory, `catalog/profiles/implementation-planner/parts/20b-neutral.md`, `agents/orchestrator.md` and `agents/implementation-planner.md` (rendered), `rules/fusion-workbench-conventions.md`, `docs/working-model.md`, `hooks/lib/__tests__/closure-after-complete-plan-pin.test.ts`, `hooks/lib/__tests__/plan-stopping-section-lint.test.ts` (comments and message), both goldens
   - Changes:
     - Part 48b, step 3, ordinary mode:
       - The plan is resolved as today. Each clause is judged on its own against evidence read in this step: a command run again with its exit code, a file's content, a commit. An executor's report and the orchestrator's memory are not evidence.
       - A clause shown to hold is listed in the closing question with its evidence and is not asked about. **Every other clause goes to the user**, with what is missing: one the evidence contradicts, one no evidence decides, one that rests on judgement. Doubt goes to the user.
       - It stays one question. With no clause left over it confirms the Finish alone. *do not finish* stays its last option, and a clause the user marks as not holding still goes into the closure note without stopping the Finish.
       - The closure note carries each judged clause with its evidence.
     - Log: `gate_hit` with `Circle stop conditions` once, as today, also when every clause was shown to hold. One `gate_response` per clause, `holds` or `does not hold` as today. A clause the orchestrator judged reads `holds — judged on <evidence>`, so a grep separates the two sources.
     - The paragraph "It is a question, not a check" goes, with its sentence on option 3 of `260817-1613_*` being reserved. One sentence replaces it: option 3 is invoked by the ruling of 2026-12-17, and the two strings stay fixed so that the corpus stays one. The archived record is not edited.
     - `mode` `autonomous` is unchanged: the clauses are not put and not judged.
     - Part 40, the approval table's row, and part 58, the `gate_response` row.
     - Part 20b, the planner's paragraph: the orchestrator judges each clause against evidence, so a clause names what would show it (a command, a file, a commit); one that needs a person's judgement is asked. Net 0 bytes or less.
     - The conventions file: "puts back to the user clause by clause" becomes "judges clause by clause". `docs/working-model.md`: the two passages on the closure read.
   - Acceptance: the pin asserts the evidence rule, that every other clause goes to the user, the judged log form, the unchanged `Circle stop conditions` sentence and *do not finish*, and no longer "put **all** remaining clauses". The orchestrator path stands at or below its baseline.
   - Dependencies: step 5

Every step ends with `cd catalog && npm test`, `cd codec && npm test` and `cd hooks && npm test` at exit 0. A step that changes a measured file regenerates the goldens it names in the same step, with the two commands in `README-hooks.md` `### Growth bounds on the shipped text`. The regenerating run fails once by design; the run after it decides. No step leaves a red for a later one. Steps 3 to 6 share rendered files and goldens, and steps 1 and 2 share `hooks/dist/`, so the steps run one after the other, in number order.

No step names `CLAUDE.md`: nothing in it states any of the five behaviours.

## Where this work stops

- Steps 1 to 6 are `done` in this plan's control file.
- `cd catalog && npm test`, `cd codec && npm test` and `cd hooks && npm test` each exit 0 at the commit that carries step 6.
- `git diff 899832e7 HEAD -- hooks/lib/__tests__/fixtures/dispatch-path.baseline` is empty, and no `*_BASELINE` or `*_HEAD_ROOM` constant differs between those two commits.
- After `cd catalog && npm run render -- claude` on that commit, `git diff --exit-code agents/ skills/` exits 0.
- `grep -rnE "no event row and no throttle|fusion ships no .\.gitignore. rule|is the whole of the enforcement" agents skills rules hooks/*.ts hooks/lib/*.ts README-hooks.md README-agents.md` prints nothing.
- The five answered records named under `## Directive` are at `implemented`, each citing the commit that realised it, and the two deferred records are unchanged.
- `.claude-plugin/plugin.json` still reads the version it reads at `899832e7`.

## API Changes

- `fusion-staging-drift --missing-halves`: new, read-only, absolute paths one per line.
- `fusion-commit-lock with`: same arguments and exit code; new stderr lines `pair completed, added <path>`.
- `gate_response` for a clause the orchestrator judged: `holds — judged on <evidence>`.

## Testing Strategy

Steps 1, 2 and 4 drive the real tracker, the real script and the block as shipped, each with a case that fails before the change. Steps 5 and 6 change what a model is told, so their tests are pins: they show the sentence is there, not that a session obeys it.

## Risks & Mitigations

| Risk | Mitigation |
|---|---|
| The temporary `core.hooksPath` disables a project's own hooks. | Every existing hook is forwarded by its original path; case (c) of step 2 holds it. |
| The injected setting reaches git calls inside the project's hooks, for example a test suite that commits in a scratch repository. | The wrappers remove it before they `exec`, and the completion acts only in the repository the region began in. |
| The added half is one another agent is still writing. | Accepted with the ruling: a commit carries both halves or the pair splits. Each added path is printed. |
| Cuts in part 55 drop an instruction along with the history. | Only explanation is cut; the class table, the two run points and the "do not widen `git add`" paragraph stay. |
| A session-wide mode is lost when the conversation is compacted. | Every item that received it carries the sentence. For later items the orchestrator asks again rather than guessing. |
| The orchestrator judges a clause too generously. | Evidence is read in this step, is shown in the closing question, and stands in the log and the closure note. |
| The neutral parts of steps 5 and 6 read wrongly on Prior. | `cd catalog && npm test` renders both hosts. No bundle is delivered by this item. |

## Open Questions

- [x] Does `ordinary` stated mid-session also apply to the package the session already holds? **Answered at plan review on 261218 by the user, option 1:** yes. Withdrawing the standing word takes effect at once on the held item too; to keep the held item `autonomous` the user must say so specifically. Step 5 carries it.
