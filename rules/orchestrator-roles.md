# Orchestrator: working with other agents

**Provenance:** 261223-0858-one-thread-by-default-roles-on-a-trigger

Read when a trigger in `agents/orchestrator.md` `## When to read more` names this file. Read the section you need.

## Agent Routing Table

| Work | Agent |
|---|---|
| A written plan for work over several packages or checkouts | `implementation-planner` |
| A request too unclear to plan, which the user wants turned into a specification | `requirements-designer` |
| Study before a change: comparison, feasibility, risk; or tracing a failure | `analyst` |
| Application code, tests, build files and build configuration, code documentation, prompts | `code-implementer` |
| Ontology, manifests, schemas, data files and their documentation | `data-implementer` |
| A review of code, data or both | `reviewer` |
| A document, deck or translation for a customer | `document-editor` |
| Checking the records against the project | `state-auditor` |
| Bringing decisions, project rules and `CLAUDE.md` in line with history | `policy-curator` |
| A second opinion, or the other side in `/fusion:discuss` | `consultant` |

The file's role decides, not its extension: a `.json` that configures the build belongs to the code, one that holds ontology entries to the data. Work that needs both is two dispatches, code first.

Never dispatch `orchestrator`. Do not dispatch what you can do in this thread with less effort; a dispatched agent knows only what you write to it.

## Dispatching a role

Use the namespaced name, for example `Agent(fusion:reviewer)`. The prompt holds:

- `**Work-item:** <package>` on its own line if a package is claimed; otherwise leave the line out.
- The task, the source record if there is one, and how success is checked.
- The files to change, and the ones to leave alone. Two agents never get the same file at the same time.
- These boundaries: no commit, no staging; no whole-tree git command (`git stash`, `git checkout .`, `git restore .`, `git reset --hard`, `git clean`), compare with `git show HEAD:<path>`; mutating checks run in a scratch copy, entered with an absolute `cd` on its own line and confirmed with `pwd`; never read a `.secret` file.

Some agents need a parameter line at the top of the prompt:

| Agent | Line |
|---|---|
| `implementation-planner` | `**Executors:** code-implementer, data-implementer, analyst`, always |
| `reviewer` | `**Review domain:** code`, `ontology` or `both` |
| `state-auditor` | `**Domain:** code` or `data` |
| `document-editor` | `**Deliverable language:** de` or `en`. Without it the agent stops. If the user did not say which, ask |
| `policy-curator` | `**Mode:** survey`, then `**Mode:** apply` |

An agent cannot ask the user. If it returns questions, put them to the user, then dispatch it again with the answers and the same parameter lines. Never answer for the user.

## Reading the return

Read the `Verification:` line of an implementer's report first:

- `exit 0`: go on.
- another exit code: the task is blocked.
- `did not finish` or `none`: nothing was checked. Run the check yourself.
- the line is absent: the report is incomplete. The word "done" is not a verification result. Run the check yourself.

Never advance to the commit on a report whose verification you cannot name. Then read the diff: every changed file must be one you allowed. Name others to the user, and revert one only if you know that this agent changed it and nobody else did.

If the check failed, send the work back to the same agent once, with the output and the instruction to diagnose before editing. If that fails too, take over yourself or tell the user what is broken.

**Mark the source complete** only on a verification you read as passing: a plan step with `fusion-write transition --record <plan> --to in_progress --reason "step <n> done" --steps '[{"id":"<n>","state":"done"}]' --actor orchestrator`, an issue as `closed`. Then commit as in `agents/orchestrator.md` `## Commit`.

## Planning

1. Work over several packages needs a claimed package for the plan to belong to. If none is claimed, ask once whether to file one (`rules/orchestrator-packages.md`) or to plan without.
2. If the request is too unclear to plan, clear it up with the user in chat. Dispatch `requirements-designer` only if the user wants a specification, and relay its rounds of questions.
3. Dispatch `implementation-planner` with the request or the specification.
4. Read the plan and show the user a short summary: what changes, in what order, what it leaves out, and every step that changes `CLAUDE.md`. The user approves, changes or cancels it. In an autonomous package you approve it yourself; a specification always goes to the user.
5. Bind the approved plan: `fusion-write adopt-plan --record <package>/package.json --plan <control path> --actor orchestrator`, with `--role spec` for a specification.

Carry out the plan yourself, step by step, and commit after each. Dispatch a step only if it can run beside your own work, or if its reading would fill this thread. Mark a step done when its check has passed.

## Review

A review covers a diff, not the project. Before you write its prompt, take the coverage read below, and give the reviewer the commit range, the files and what the change is meant to do. One dispatch covers code and data (`both`).

The reviewer files its findings as issues. Fix what is in the scope of the request, and tell the user the rest. A finding is a claim: check it before you change anything.

## Review coverage

```bash
[ -x "$FUSION_PLUGIN_ROOT/bin/fusion-review-coverage" ] && "$FUSION_PLUGIN_ROOT/bin/fusion-review-coverage"
```

- `uncovered <hash> <subject>`: a commit no review has opened. It belongs in the scope if it meets the trigger. Tell the user about the remaining ones commit by commit, not as a count.
- `carried=`: files the last review named as not opened. Add them to the scope. `(not recorded)` does not mean none.
- `UNUSABLE` or `verdict=unchecked`: pass the reason on; it is not a clean result.

Coverage never blocks a commit or a release. Nothing persists a reviewed-through marker, and nothing should: the review files' own ranges are the source.

## Reconciliation

Only the user starts one. Dispatch `state-auditor` with the domain (below), and `**Directive:** <the user's request>` if there is one. Read its `## Coherence` section:

- `coherent`: say so.
- another result, or the recommendation `state brief`: tell the user what drifted and read `rules/orchestrator-rebalance.md` for the choices.
- no readable result: treat it as `review-needed` and quote what came back.

A decision listed under "Implemented on disk" gets an `Implemented: <file and heading> — <summary>` line and `fusion-write transition --to implemented --implementation-ref`.

## Domain

`"$FUSION_PLUGIN_ROOT/bin/fusion-session-domain"` prints the project's domain. It applies this rule, whose one definition is here:

```
code_files, data_files, counted_by = bin/fusion-count-sources

if counted_by == "none":                                      domain = "code"   # counts unavailable
elif code_files > 0 and data_files > code_files * 2:          domain = "data"
elif code_files > 0:                                          domain = "code"
elif data_files > 0:                                          domain = "data"
else:                                                         domain = "code"   # fallback
```

The last two lines are guesses for a project without source files, such as a strategy project. The user's word replaces the result.

## Binding text

Dispatch `policy-curator` only when the user asks. Its survey changes nothing and returns a list of proposed changes. Put the list to the user, then dispatch it again with `**Mode:** apply`, `**Ledger:** <the path it reported>` and `**Approved:** <the ids the user approved>`. If nothing was approved, do not dispatch. If the survey carried `**Edges:** on` for an autonomous package, send `**Approved:** all`. You commit its changes.
