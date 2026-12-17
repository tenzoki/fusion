# Consultation: how fusion steers Claude Code today, what that improves, and which observations led there

**Date:** 2026-11-23 09:59
**Status:** Complete
**Requested by:** Kai Stalmann (chat request: analyse how fusion steers Claude Code today, what it improves by doing so, and which observations, ideas and decisions of the last months led to the current state)

All statements are as of commit `41f7bcb5`, plugin version 13.5.1 (`.claude-plugin/plugin.json`). This report builds on two earlier ones, `261122-2135-fusion-retrospective-article-material.md` and `261123-0707-ai-errors-and-what-correcting-them-took.md`. Where a figure is taken from them without a fresh check, the line says so.

## Question

Three questions. By which means does fusion steer Claude Code today? What does that steering demonstrably improve? Which observations, ideas and decisions between May and November 2026 produced the current design?

## Context

Fusion is a Claude Code plugin. It can influence a session through four channels the host offers: text the model reads (agent prompts, skill bodies, rule files), programs the model is told to call, hooks that run around tool calls, and questions put to the user. The first commit, `b05b423a` of 2026-05-04, used all four and put the hooks at the centre: a guard that blocked writes. Today's version uses the same four channels with the weights reversed.

## Analysis

### 1. How fusion steers Claude Code today

Fusion steers through five means. They differ in one property that matters more than any other: whether the means can refuse, or can only ask.

| Means | What it does | Can it refuse? |
|---|---|---|
| Text the model reads | Role, scope, procedure, reasoning norms, style | No. It asks. |
| Helper programs the model calls | Answer where a file goes, write every state change, compute the order of work | Yes, within what they own |
| Hooks around tool calls | Record what happened; feed four measurements back to the model | No. Every call is allowed. |
| Questions to the user | Stop at defined conditions and hand over the decision | Yes, through the person |
| Git | The only channel between parallel sessions | Yes, as a merge conflict |

**Text.** Eleven agent prompts define the roles (`ls agents/`); none declares a tool allowlist, so every role inherits the session's full tool set and its scope is prose (`README-agents.md` `### Inheritance model`). Each agent's first step runs `bin/fusion-rules <agent>` and reads every file it prints. Measured today with `bin/fusion-rules <agent> | xargs wc -c`: a coding dispatch reads 85 804 bytes of rules and voice profile, the consultant 99 825, the orchestrator 115 759 on top of its own 98 663-byte prompt. The rule set carries three kinds of content: where records go and which states they take (`rules/fusion-workbench-conventions.md`), five reasoning norms (`rules/critical-stance.md`), and a style contract for everything a person reads (`rules/user-facing-output.md`). Seventeen skill directories (`ls -1d skills/*/`) turn recurring procedures into commands whose body becomes the user's prompt.

**Helper programs.** The helpers are where text stops asking and a program starts answering. `bin/fusion-paths` resolves every write target once, at the start of a run, so no agent decides where a file goes (`rules/fusion-workbench-conventions.md` `## Path Resolution`). `bin/fusion-write` is the single route to a state change; the codec behind it refuses an edge the transition table does not contain and refuses a claim by a checkout that does not hold it (same file, `## Work packages`; `bin/fusion-write`, header). `bin/fusion-work-order` computes the order of work from dependencies the user confirmed; no agent ranks. The limit of this means is plain: a helper governs only what passes through it. An agent that edits a control file by hand is not stopped at the edit.

**Hooks.** The hooks decide nothing. `hooks/guard.ts` allows every call and writes a trace row per write-tool call and a start row per agent dispatch; its header says "Nothing here guards anything". `hooks/tracker.ts` writes the matching completion rows and feeds four measurements back into the model's context on narrow triggers: commits no reviewer has opened, records a commit left unstaged, citations in a retired form, and temp paths that do not survive a reboot. The session-start hooks export the plugin root and put the session identifier in front of the model (`hooks/hooks.json`, `hooks/session-id.ts`).

**Questions to the user.** The orchestrator prompt lists twelve conditions under which it stops and asks, among them a produced spec, a produced plan, any data or ontology change, destructive operations and ambiguous tasks (`agents/orchestrator.md` `## Human approval rules`). A package the user marked `autonomous` answers the questions about its own solution; questions that weigh the project stay with the user. The stop itself is prose, so it holds only as well as the model follows it. What makes it effective is that the person sees a missing question at the next step.

**Git.** Since the bus was removed on 2026-06-02 (`9abba068`), parallel sessions exchange nothing except commits. A claim on a package, a message to another checkout and the campaign record all travel by push and pull. Two checkouts that claim the same package collide at the merge, which is detection and not prevention (`rules/fusion-workbench-conventions.md` `## Work packages`).

One sentence summarises the present design. Fusion asks the model in text, lets programs answer what programs can decide, records everything in hooks, and leaves every judgement about direction to a person.

### 2. What the steering improves

We separate what is shown by construction or by the project's own records from what has never been measured.

**Shown.**

- **Work survives the session.** Sub-agents share no memory, so every plan, defect, decision and review is a file, and a new session resumes from disk. The persistence holds by construction (`docs/philosophy.md`, point 2).
- **The bookkeeping cannot be forgotten.** Dispatch and commit rows were once a prompt mandate; since v10.8.0 the hook writes them, "a writer that cannot forget" (`hooks/guard.ts`, header). The event log holds 1 690 dispatch-start rows and 1 605 commit rows (own count over `orchestrator-events.jsonl`, 9 557 lines).
- **Record state cannot drift from its label.** Before the control files, 39 of 94 decision records carried a status header that contradicted their marker (`rules/fusion-workbench-conventions.md` `## Decision Record Template`). State now lives in one machine-written field.
- **Placement is not a judgement.** The resolver applies the origin rule once; an agent holds no branch for it.
- **The person is asked at defined points.** The log holds 928 recorded answers to such questions (own count, `gate_response` rows).
- **Several checkouts can work one project without a server.** In the two-checkout trial of 2026-11-22 three questions were answered centrally and the record route worked; 20 of the 31 criteria were met, 6 failed and 5 were not tested (`261121-1826-live-trial-two-checkouts.md`, line 230).

**Not shown.** No record demonstrates that Claude Code with fusion produces better work than Claude Code without it. The spec for the September cut says so about its own evidence: "fusion charges a large, fixed, measured cost whose value has never been demonstrated" (`260909-1615_*_spec-cut-fusion-to-a-working-minimum.md`, line 36). A search of the live workbench for three phrasings of such a comparison returned no comparison record. The effect of the reasoning norms and the style contract on output quality is likewise unmeasured; they are text, and section 1 says what text can do.

**Cost.** The cost is known and is paid on every dispatch: the byte figures above, read before any work starts. The event log carries no token field, so the cost cannot be priced.

**Inference:** the durable gains sit where a program or a file took over from an instruction, and the unproven part is the share of the design that is still instruction.

### 3. How fusion got here

The path is a sequence of measurements, each followed by a removal or by moving a duty from text into a program. The table gives the chain; dates are commit or tag dates read from `git log`.

| When | Observation | Idea | Decision |
|---|---|---|---|
| 2026-05-04 | Starting point: 13 agents, a blocking guard, a fixed pipeline (`b05b423a`; pipeline detail from the earlier report) | Compliance over speed | Initial release, v2.3.0 |
| 05-16 to 06-02 | The bus between sessions added surface and the user still opened the second terminal by hand (`9abba068`) | Sessions already share a repository | Bus removed; git is the channel |
| July | One unit of work was spread over six places (package `260716-1847-workbench-umbau`; wording from the earlier report) | File by origin, which an agent knows, not by reach, which it would guess | One container per unit of work, one path resolver |
| 08-05 to 08-07 | All 17 guard blocks in four days of a real project were false alarms (`260805-1830_*_alle-17-guard-blocks-…`); the classifier stood at 12 923 lines (`rules/critical-stance.md` §4) | The question "which files will this command write" cannot be decided from the command's text | Stop predicting (`260807-0825_*_should-the-guard-predict-shell-writes-or-enforce-them.md`), v6.0.0 |
| 08-09 to 08-16 | 24 consecutive false blocks from the branch policy; protected paths never caught their target; no installation had armed the last deny (`README-hooks.md` `## Concept`) | A check earns its place by a real hit | v7, v8, v10: the hooks only observe, since 08-16 |
| 08-15 | Days after the largest deletion the code was larger than before it: "The binding constraint is the rate of addition, not the size of the system" (package `260815-0007`) | Bound growth, not size | Eight unused mechanisms removed (v9.0.0); failing tests bound how much the shipped text may grow |
| late August | Model-written log rows went missing; seven stated counts were wrong and no test found one (`260826-1252_*`) | What must happen every time is written by a program; a number is derived or its members are named | Hook-written dispatch rows (v10.8.0); `rules/critical-stance.md` §5 |
| 09-09 to 09-11 | One coding dispatch read 183.8 KiB, a full session close 950.8 KiB; 26 of 53 sessions ran no productive dispatch (spec `260909-1615_*`, lines 20 to 22) | A fixed cost needs a shown value | v11.0.0: work loop, session history, closing pipeline and five agents removed; 15 agents became 11 |
| 09-13 | The last tool allowlist blocked new tools and enforced nothing else (`260913-0909_*`) | Scope is prose anyway | No agent carries an allowlist |
| 09-20 to 09-22 | A session told to run stopped three times before its first fix (earlier report); approvals about the solution were answered the same way each time | The user's standing answer belongs in a field, not in repeated questions | `autonomous` mode per package (`57e2b7eb`) |
| 09-28 to 10-09 | State read off filenames drifted and broke citations at every rename | State is data with one writer | v12.0.0 renames the store; v13.0.0 puts state in JSON control files only `bin/fusion-write` changes |
| 10-10 | A second host (Prior) needs the same roles (`261010-1235-how-is-the-host-neutral-role-text-…`) | One source, two renders | Prompts and skills are generated from a catalog (`README-agents.md` `## Plugin structure`) |
| 11-05 to 11-22 | A consuming project runs four to seven checkouts with no overview or steering (package `261108-1924`; project detail from the earlier report) | One versioned record with a lane per checkout and a single steering session | Campaign shipped as 13.5.0 on 2026-11-11; peers following and asking back is in trial |

Six ideas run through that table and now define the design.

1. **Decide only what the inputs can decide.** The guard's question had no answer; the surviving checks read what the repository shows after the fact (`rules/critical-stance.md` §4).
2. **An instruction does not enforce.** A "MUST" in a prompt loses to task pressure (same section, the checkpoint paragraph). Enforcement is a program that refuses or a person who reads.
3. **Duties that must happen every time move out of the prompt.** Log rows, state changes and placement each went from text to a program.
4. **A mechanism stays only on a measured hit.** Every removal from August on cites its own count.
5. **Growth is bounded at the rate, by a failing test.** Deletion alone did not hold.
6. **One home per fact.** Restated text drifts; the October migration releases repeated the lesson (earlier report, not re-read here).

The newest work repeats the oldest lesson. In the trial both sessions spoke at every wake although the shipped text tells them to stay silent, and the analysis notes this "may not yield to a text fix alone" (`261121-1826-live-trial-two-checkouts.md`, line 331). Idea 2 predicts exactly that outcome.

## Recommendations

1. We recommend settling the trial's silence failure by mechanism and not by rewording: a session that is never woken by its own push has nothing to announce. The choice changes the acceptance criteria, so it is the user's ruling, as the trial analysis already states.
2. We recommend one comparison run before the next larger feature: a small task set done once with fusion and once with plain Claude Code, defects counted by one reviewer. The value of the text-based share of fusion stays an assumption until then. Design and execution belong to the `analyst`.
3. A token field in the event log would let every later cost statement be priced. This is a `code-implementer` change and needs a plan first.

## Open Questions

- [ ] Does the comparison in recommendation 2 take place in fusion's own repository or in a consuming project? The answer decides whether its result generalises.
- [ ] The starting pipeline, the July complaint, the three early stops of an autonomous session and the four-to-seven-checkout project are taken from the report of 2026-11-22 and were not re-read at their sources.
- [ ] The three decision records that matched the comparison search were judged unrelated by their titles only.

## Sources

- `git log`, `git tag`, `git ls-tree` at `41f7bcb5`: root commit `b05b423a` (13 agents), tags v6.0.0 (2026-08-07), v7.0.0 (08-10), v8.0.0 (08-12), v9.0.0 (08-15), v10.0.0 (08-17), v11.0.0 (09-11), v12.0.0 (09-28), v13.0.0 (10-09), v13.5.0 (11-11), v13.5.1 (11-15); commits `66bc3bc1`, `9abba068`, `57e2b7eb`
- `hooks/hooks.json`; headers of `hooks/guard.ts`, `hooks/tracker.ts`, `hooks/subagent-stop.ts`, `hooks/session-start.ts`, `hooks/session-id.ts`; header of `bin/fusion-write`
- `README-hooks.md` `## Concept`, `### Growth bounds on the shipped text`; `README-agents.md` `## The agents`, `## Dispatch parameters`, `## Workflow patterns`, `## Plugin structure`, `## Invariants`
- `rules/agent-setup.md`, `rules/fusion-workbench-conventions.md`, `rules/critical-stance.md`, `rules/user-facing-output.md`; `docs/philosophy.md`, `docs/working-model.md` sections 2 to 4, `docs/campaign.md`
- `agents/orchestrator.md` `## Human approval rules`
- `fusion-workbench/orchestrator-events.jsonl` (9 557 lines; row types counted with `jq`)
- Records: `260909-1615_*_spec-cut-fusion-to-a-working-minimum.md`, `260805-1830_*_alle-17-guard-blocks-…`, `260807-0825_*_should-the-guard-predict-shell-writes-or-enforce-them.md`, `260913-0909_*_may-the-orchestrator-reach-every-tool-and-may-an-agent-dispatch-another.md`, `260826-1252_*_how-does-this-project-keep-a-cardinality-stated-in-prose-true-…`, `261121-1826-live-trial-two-checkouts.md`; packages `260716-1847`, `260815-0007`, `260909-1700`, `261108-1924`, `261119-0905`
- Earlier reports: `261122-2135-fusion-retrospective-article-material.md`, `261123-0707-ai-errors-and-what-correcting-them-took.md`
