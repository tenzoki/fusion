# Implementation Plan: one thread by default, roles on a trigger

**Date:** 2026-12-23
**Spec:** none, planned from the package narrative and the dispatch
**Decidability:** The mechanism must answer "does this work need another role?". Whether a change is risky in general is not decidable from a request. The core therefore tests facts it can read: the user named the role, the work spans several packages or checkouts, a release is next, or the diff touches a listed class.

## Directive

See `261223-0858-one-thread-by-default-roles-on-a-trigger.md`. Evidence: the token report of 2026-12-22 (kept on the user's machine), "Second addendum".

## Current State

- `agents/orchestrator.md` (98,926 bytes) is **generated**. So are the other `agents/*.md` and `skills/*/SKILL.md`: the sources are `catalog/profiles/<id>/parts/`, tagged `neutral`, `claude` or `prior`. Edit parts, then run `npm ci` once and `npm run render -- claude` in `catalog/`. A hand edit of a generated file fails the catalog suite.
- `bin/fusion-paths` takes a consumer's keys from its prompt alone, so a trigger file only gets keys the core names. `path-literal-lint` forbids store names in prompts.
- `hooks/session-start.ts` reads the domain cascade out of `agents/orchestrator.md` at run time, so the cascade must move, not vanish.
- `fusion-commit-lock with` already runs a `pre-commit` wrapper that adds missing pair halves. The lock appends its `commit` row after the commit.
- `skills/` has about 1.6 KB of head-room left. `rules/` has no surface bound of its own, only the per-path total. Trigger files therefore go to `rules/`, and nothing emits them.

## Approach

Choices taken:

1. **Startup costs no call.** A SessionStart command prints what `fusion-paths orchestrator` answers, plus the claimed package's mode, a live campaign, and project rule files. A session without a workbench gets no line; it works normally and mentions `/fusion:setup` once if a record is wanted.
2. **Event rows travel with the next ordinary commit.** The last row stays in the working tree until then. A log-only commit happens only when a pull or rebase needs a clean tree (`fusion-campaign sync`, `/fusion:news`). Accepted: a finished session may show one modified file, and peers see its last row one commit later. In a lane, `sync` still settles it.
3. **The commit message goes through a quoted heredoc to `git commit -F -`** inside the lock call: no message file, one call. The skills keep their file form.
4. **No push on the default path** unless the user asks or the session is in a campaign lane.
5. **A decision stops at `answered`** on the default path. `implemented` needs a hash, hence a second commit; reconciliation moves it on request.
6. **Executors and record-writing roles get a short sheet** instead of the 68 KB conventions; only `state-auditor` and `policy-curator` keep the full file.
7. **Both hosts get the new default**, because `261009-1024-fusion-is-the-one-source-of-role-texts-and-workflow-rules-for-both-hosts.md` allows one source only. No Prior bundle is built here.

## Implementation Steps

Steps 1 to 5 are **dispatch A**, steps 6 and 7 **dispatch B**.

1. **The lock carries the event log; helpers explain themselves**
   - Executor: code-implementer
   - Files: `bin/fusion-commit-lock`, `bin/fusion-record`, `bin/fusion-write`, `rules/commit-lock.md`, `hooks/lib/__tests__/fusion-commit-lock.test.ts`, `hooks/lib/__tests__/campaign-sync.test.ts`
   - Changes: the `pre-commit` wrapper also adds `fusion-workbench/orchestrator-events.jsonl` when it is tracked, modified, not in conflict, and the index already holds at least one other path. It uses the existing `added` list, so a `git commit -- <path>` leaves no stale index entry. Log-only regions behave as today. `--help` on both helpers prints the subcommands with one example each and exits 0. `rules/commit-lock.md` states the new travel rule and drops the text it replaces.
   - Check: new cases pass: a second commit holds the first one's row; an empty index still fails; an untracked log is left alone; both workbench geometries; a heredoc message with an apostrophe, a backtick, `$x` and a blank line arrives byte for byte through `with`.
   - Dependencies: none

2. **Session context at start, and the slice for dispatched roles**
   - Executor: code-implementer
   - Files: new `bin/fusion-session-context`, `hooks/hooks.json`, `bin/fusion-rules`, new `rules/workbench-essentials.md`, `rules/agent-setup.md`, `hooks/lib/__tests__/hooks-wiring.test.ts`
   - Changes: the helper prints plain lines, silent outside a workbench: the `fusion-paths orchestrator` output, `package=` with its mode or `none`, `campaign=live` only for a local campaign at `running` or `paused`, `rule=` per project file `fusion-rules orchestrator` emits. A resolver failure becomes one line with its reason. It is a SessionStart command of its own and must never mint an identity (it runs beside the minting hook). The banner loses "run /fusion:setup before any other work". `fusion-rules orchestrator` emits only the chat voice and project rules. The eight roles other than `state-auditor` and `policy-curator` get `workbench-essentials.md` (at most 6 KB: control file against narrative, filing and answering calls, filename and citation form, who filed it, issue or decision, temp files, `.secret`, section pointers into the conventions) in place of the conventions file.
   - Check: in a scratch workbench the helper prints the keys in under one second and nothing outside one; `bin/fusion-rules code-implementer` names no conventions file; `state-auditor` still does.
   - Dependencies: none

3. **The core and three trigger files**
   - Executor: code-implementer
   - Files: `catalog/profiles/orchestrator/profile.json` and `parts/`, generated `agents/orchestrator.md`, new `rules/orchestrator-roles.md` (at most 14 KB), `rules/orchestrator-packages.md` (12 KB), `rules/orchestrator-campaign.md` (7 KB), `rules/orchestrator-rebalance.md` (pointers, shorter), `hooks/session-start.ts`, `hooks/lib/domain-cascade.ts`, `hooks/dist/`
   - Changes: write the core new, in the style of the pilot's convention; do not edit the old text down. Aim 10 KB, ceiling 16,384 bytes. It holds:
     - **Work**: plan in your head or in chat, edit code and data, build, test, commit, report once. Ask only where the answer is the user's. No "go on?" after each commit.
     - **Evidence**: a check counts when its command and exit code were seen; unit tests do not prove wiring; a fix to one instance is not a fix to the class.
     - **Decisions**: when to file one (a later reader would otherwise re-derive it) or ask; the literal `create` and `transition --to answered` calls with the `Answered:` line and `--answer-ref '"<basename>.md"'`; the `create --kind issue` call for a defect left unfixed.
     - **Commit**: the one literal lock call with `git reset -q`, absolute paths and the heredoc. One commit per finished piece, record files in the same list, no event rows by hand.
     - **Safety**: no whole-tree git command, stage by name, commit under the lock, foreign changes stay, never read `.secret`, ask before destructive acts, structural ontology changes and files outside the project, questions as plain chat text, no `AskUserQuestion`.
     - **Mode**: on an `autonomous` package choices about the solution are not asked; destructive, structural-ontology and ambiguous cases are filed as a decision and skipped.
     - **Triggers**, one table row each with the file to read: a role named by the user; planner for work over several packages or checkouts; reviewer before a release, or when the diff touches authentication or secrets, deletion or migration of stored data, locking or concurrency, or a public interface or file format others consume; package operation or closure; `campaign=live`; reconciliation. Plus one line naming every `$OUT_*` and `$SCAN_*` key the trigger files use, and `fusion-paths` again after a claim.
     `roles`: routing table, dispatch contents, reading a return, planner and requirements relay, review scoped to the diff with the coverage read, reconciliation and the cascade block. `packages`: operations table, mode inheritance, takeover, closure. `campaign`: `sync` rows, lane questions. Delete Setup, the staging-check chapter, the event-type table, the per-step question, plan-step states during own work, and the history of removed mechanisms. `gate_hit` and `gate_response` rows survive only in closure and lane flows, with one template in each file. `session-start.ts` reads the cascade from `rules/orchestrator-roles.md`. Prior parts: keep the host-service facts, drop the old ceremony.
   - Check: `npm test` in `catalog/`; `npm run render -- prior <empty scratch dir>` succeeds; `wc -c` within every ceiling.
   - Dependencies: 1, 2

4. **Re-point the shipped text that cites the old prompt**
   - Executor: code-implementer
   - Files: catalog parts of `code-implementer`, `data-implementer`, `implementation-planner`, `requirements-designer`, `reviewer`, `state-auditor`, `policy-curator`, `skill-setup`, `skill-commit`, `skill-cleanup`, `skill-news`, `skill-reconcile`, `skill-wp`, `skill-help`; `rules/fusion-workbench-conventions.md`, `rules/review-contract.md`, `rules/workbench-tracking.md`, `rules/user-facing-output.md`; header comments in `bin/` and `hooks/`
   - Changes: every `agents/orchestrator.md` heading citation points at its new home. Planner: default is a short plan for multi-package work, no prototype. Setup skill: once per project, keeps workspace, voices, temp directory and due checks, takes over the monitor refresh, loses the rules-and-paths step and "never skip". Commit and cleanup skills: delete "Then commit the event log alone". News skill: dirt in the event log alone does not block the pull offer; on yes, settle the log under the lock and `git pull --rebase`. Help skill: the daily loop without a role chain.
   - Check: `grep -rnE 'orchestrator\.md. .#+ ' agents skills rules bin hooks --include='*.md' --include='*.ts' --include='fusion-*'` names only headings that exist; catalog suite passes; `skills/` total does not grow.
   - Dependencies: 3

5. **Tests follow the new text**
   - Executor: code-implementer
   - Files: `hooks/lib/__tests__/`, `hooks/lib/__tests__/fixtures/`
   - Changes, by file:
     - **Delete:** `staging-check-this-commit-pin`; the orchestrator cases of `commit-message-path` (its skill and workbench cases stay); the setup-key case of `path-literal-lint`.
     - **Re-point to `rules/orchestrator-roles.md`:** `domain-cascade`, `domain-cascade-order-lint`, `executor-verification-report-lint`, `review-coverage-mandate`, `review-coverage`, `deliverable-language-lint`.
     - **Re-point to `rules/orchestrator-packages.md`:** `closure-after-complete-plan-pin`, `session-mode-pin`, the message in `plan-stopping-section-lint`, the comments in `agent-dispatch-observation` (opt-in, live model). Keep only assertions whose behaviour survives.
     - **Adapt:** `rules-emission-golden` (orchestrator loses the style contract), `context-manifest`, `derivable-enumerations-lint`, `fusion-paths`, `hook-route-exclusion` if the new command is listed there, `reference-resolution-lint` `BASELINE`.
     - **New:** `orchestrator-core.test.ts`: the 16,384 ceiling; every trigger file named exists; the decision and commit calls, extracted from the core, run in a scratch workbench and leave one commit with work, record pair and pending event row.
     - Regenerate the two growth goldens. No baseline or head-room moves.
   - Check: each touched file run alone with `npx vitest run`; report test counts. Expected red until step 6, and nothing else: `reference-resolution-lint`, `derivable-enumerations-lint`, the README case of `domain-cascade`.
   - Dependencies: 1, 2, 3, 4

6. **Documentation**
   - Executor: code-implementer
   - Files: `CLAUDE.md`, `README.md`, `README-agents.md`, `README-hooks.md` (helper roster, lock row, generated cascade paragraph), `docs/working-model.md`, `docs/philosophy.md`, `docs/fusion-intro.md` (German), `docs/campaign.md`, new `docs/upgrading-to-v14.md`
   - CLAUDE.md: its lines on the agents, rules loading and the setup skill describe the old default, and every session here acts on them; corrected in place, no byte added.
   - Changes: the main session does the work, roles run on a trigger, records and campaigns unchanged. The upgrade note says: no data migration; no automatic push; no per-commit question; the event log may stay modified after the last commit; roles on request.
   - Check: the three files of step 5's expected red are green; `wc -c CLAUDE.md` at most 7,875.
   - Dependencies: 5

7. **Verify in place, then 14.0.0**
   - Executor: code-implementer
   - Files: `.claude-plugin/plugin.json` (version, description), pin examples in `install.sh` and `README.md`
   - Changes: bump. First run one live trial (budget $2) in a scratch project with `claude -p --plugin-dir <this tree> --agent fusion:orchestrator` on a small fix that contains one user decision, with a second small fix after it.
   - Check: trial transcript shows no `Agent` call, no read of the conventions, no hand-written event row; `git log` shows two commits, the second holding the first one's row; one decision at `answered`. Then the full hooks suite, the catalog suite and `claude plugin validate .` pass. The known baseline failure (`citation-sweep.test.ts:804`) did not reproduce at `12829a23`: the dry run reports `files=0 rewrites=0`. If it returns, `bin/fusion-citation-sweep --dry-run` names the file; correct the citation there, never the test.
   - Dependencies: 6

Commits: one after dispatch A, its message naming the expected reds; one after dispatch B on a green suite. Nothing is pushed or tagged.

## Rulings this contradicts

For the dispatcher to supersede, citing the user's words in the package narrative. File one decision record for the new default and point each at it.

| Record | What changes |
|---|---|
| `260827-1120_*_how-often-does-the-review-pass-run.md` | review at each package closure becomes review on a trigger |
| `260827-1330_*_does-the-session-ask-for-its-directive-first-and-wait-silently.md` | the Setup ceremony and the directive question go |
| `260918-0804_*_what-stops-two-checkouts-from-working-one-job-when-the-work-hangs-on-no-item.md` | still asked before a planner dispatch, but own planning no longer asks |
| `260830-1843_*_how-does-the-commit-lock-stop-leaving-the-tree-it-just-committed-dirty.md` | the lock now stages one file nobody named |
| `261214-2148-may-a-helper-stage-the-control-file-beside-a-narrative-the-caller-named.md` | "nothing else" is widened by the event log |
| `261108-2301-how-does-a-working-session-rebase-pull-over-the-log-row-the-lock-just-appended.md` | `sync` runs in lanes and on request, not after every commit |
| `260921-0842_*_how-does-a-work-item-tell-the-orchestrator-to-work-it-without-asking.md` | answered approvals are logged only in closure and lane flows |
| `260827-0910_*_does-every-dispatch-carry-the-full-user-facing-style-contract.md` | the orchestrator no longer loads the full contract |

The last three and `260918-0804` are narrowed, not reversed. The clean tree at session end, the fix of `260921-1349_*_the-session-end-row-is-written-after-the-last-commit-and-no-ending-step-commits-it.md`, is given up knowingly.

## Where this work stops

- `wc -c agents/orchestrator.md` prints at most 16,384.
- The hooks and catalog suites pass, with test counts reported.
- The trial of step 7 showed request to commit with no subagent and no log-only commit.
- `plugin.json` reads 14.0.0, and no tag or push was made.

## Risks & Mitigations

| Risk | Mitigation |
|------|------------|
| The staged log surprises a user's own commit | only under the lock, only when tracked, stated in the upgrade note |
| A role misses a rule it needs | the sheet points at conventions sections, which stay readable |
| Running sessions hold the old prompt after an update | the upgrade note asks for a restart |

## Open Questions

None blocks the work. Not in this package: the cost measurement, a cheaper implementer model, a rebuilt Prior bundle.
