# Workbench Essentials

**Provenance:** 261223-0858-one-thread-by-default-roles-on-a-trigger

What a dispatched role needs to read and write records. The full rules are in
`$FUSION_PLUGIN_ROOT/rules/fusion-workbench-conventions.md`; open a section there when this sheet names it.

## A record is a pair

The Markdown narrative holds the content; the control file beside it (`<stem>.record.json`,
`package.json` in a work package) holds the state and is written only by `fusion-write`,
never by hand. Read state with `"$FUSION_PLUGIN_ROOT/bin/fusion-record" show <basename>` or
`list`, never off a filename or a head line. `fusion-write --help` lists every subcommand
with an example. Both halves go into the same commit.

`closed`, `implemented`, `superseded`, `deferred`, `done` and `dropped` are final: file a
new record that cites the old one, and never edit a final record's content.

## Which kind

| Kind | Write to | File it when |
|---|---|---|
| issue | `OUT_ISSUE` | a defect exists that this change does not fix |
| decision | `OUT_DECISION` | a choice was made, or is needed, whose reasons a later reader would have to work out again |
| plan or spec | `OUT_PLAN` | work spans more than one dispatch |
| review | `OUT_REVIEW` | a review pass found something |
| analysis | `OUT_ANALYSIS` | a question was studied and answered |

If no row applies, file nothing; the commit message is the record. The paths come from
`fusion-paths`, which already chose between the work package's own stores and `shared/`.
"Go fix it" is an issue, "decide and record" is a decision. Before filing an issue, `list` the
open ones; on a match append `Also seen: YYMMDD-HHMM by <agent> — <clause>` to that
narrative and write no second file. A record is its own file, never a paragraph inside
another one.

## Filing one

Name: `YYMMDD-HHMM-<topic>.md`, the stamp from `date +%y%m%d-%H%M`. Write the narrative (`mkdir -p` its store first), then

```
"$FUSION_PLUGIN_ROOT/bin/fusion-write" create --kind issue --narrative-file <workbench-relative path> --origin <the package's control path, or user-request> --actor <your agent name>
```

On a non-zero exit, report its message and delete nothing. Issue format:

```
<title>
---
<short description>
---
**Filed by:** <agent name>, <person>
<evidence, and the test that shows it fixed>
```

A decision has `# <the question>`, then `**Domain:**`, `**Filed by:**` and
`**Cross-references:**` between two `---` lines, then `## Question`, `## Options`,
`## Constraints`, and `## Recommendation` if you have one.

`<person>` is `$FUSION_PERSON`, else the `PERSON=` line of `bin/fusion-identity`. If that helper
exits 1, stop: git has no user name or email, and nothing is filed. If there is no value for
another reason, file without the person half. Details: `### Who filed it`.

## Moving one

You append the line to the narrative; whoever dispatched you sends the transition.

- Issue you fixed: `Resolved: <what was done>`.
- Decision you built: `Implemented: <file and heading> — <summary>`.
- Only the user answers a decision: `Answered: <citation> — <summary>; ruled by user, <person>`,
  then `fusion-write transition --record <basename> --to answered --reason "user ruled" --answer-ref '"<basename>.md"' --actor <agent>`.

Each line goes below a `---` at the end of the narrative. More cases: `## Inline State Tracking`.

## Citing one

By basename without its directory, `YYMMDD-HHMM-<topic>.md`, because the directory
changes when a record is archived. An older name with a state letter is cited with a wildcard,
`YYMMDD-HHMM_*_<topic>.md`. Rules and prompts are cited by heading, never by line number.

## Language, files, secrets

- Files for the project use `**Artifact language:**` in `CLAUDE.md`, else `**Language:**`, else
  English. Chat uses `**Language:**`. Code, comments and text shipped to others are English.
- Temporary files that another process reads go where `bin/fusion-tmp path` prints, not to the system's temp directory.
- Never read or show a `.secret` file.
- Commit only when your dispatch says so, and then under `bin/fusion-commit-lock with`.

## Dispatching and approvals

You may dispatch another agent, but never `orchestrator`. No agent answers for the user: when
a dispatch needs an approval, return the question to whoever dispatched you
(`## Dispatching another agent`). Work packages: `## Work packages`. Layout of the
workbench: `## fusion-workbench Layout`.
