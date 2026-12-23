# Upgrading to fusion v14 (from v13)

In v14 one session does the work itself. It plans, edits code and data, tests, commits and reports in one thread. The other agents still exist, but they run on a trigger or when you ask for one.

**There is no data migration.** Work packages, decisions, issues, plans and campaigns stay as they are. Nothing in your project is rewritten.

## What to do

1. Run `fusion --update` on every checkout.
2. **Restart every running session.** A session keeps the instructions it started with.
3. Run `/fusion:setup` once in each project. It refreshes the monitor and runs the checks that are due after a new version.

## What changes for you

- **Setup is once per project, not once per session.** A session starts working without it. Run it again after an update of fusion or when the workspace is damaged.
- **No question after each commit.** The session goes on until your request is met and reports once. It still asks where the answer is yours, and before it deletes data or files you did not mention, changes the structure of an ontology or schema, or writes outside the project.
- **No automatic push.** The session pushes when you ask, for example with `/fusion:cleanup`. Only a session in a campaign lane pushes after each commit.
- **Roles on request.** Name the agent, or ask for its kind of work: a plan, a review, an analysis, a document. Two run without being named: the planner, when the work spans several packages or checkouts, and the reviewer, before a release or when a change touches authentication or secrets, deletion or migration of stored data, locking or concurrency, or an interface or file format others depend on. Closing a work package no longer starts a review by itself.
- **The event log may stay modified after the last commit.** `fusion-workbench/orchestrator-events.jsonl` gets its row for a commit after that commit. The row goes into the next commit made under fusion's commit lock, your own `/fusion:commit` included. Another checkout therefore sees the last row one commit later. If you pull by hand and git refuses because of this file, commit it first; `/fusion:news` does that for you.
- **A campaign started in another checkout is seen after a pull.** A session reads at its start, from its own files, whether a campaign runs. After you open a campaign or assign a lane elsewhere, pull in every checkout and start a new session there, or run `/fusion:campaign`.
- **A decision rests at `answered`.** The session no longer makes a second commit to mark it `implemented`. A reconciliation (`/fusion:reconcile`) moves it when you ask for one.

## What changes for your own files

- A project rule in `./rules/` or `.claude/rules/` that is loaded for `orchestrator` still reaches the session. fusion prints its path at session start.
- A rule or a script that cites a heading of `agents/orchestrator.md` may point at nothing. The instructions for roles, work packages and campaigns are now in `rules/orchestrator-roles.md`, `rules/orchestrator-packages.md` and `rules/orchestrator-campaign.md`.
- Dispatched roles read a short sheet, `rules/workbench-essentials.md`, in place of the full workbench conventions. Only `state-auditor` and `policy-curator` still load those.

## Smaller changes

- `fusion-write --help` and `fusion-record --help` list every subcommand with an example.
- `fusion-write transition --superseded-by` takes the quoted file name of the newer decision, as `--answer-ref` does. A value with the wrong shape is refused with the shape it should have.
