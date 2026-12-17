# Consultation: what eight months of fusion taught — material for a long article

**Date:** 2026-11-22 21:35
**Status:** Draft
**Requested by:** Kai Stalmann (user request in chat: a longer article on the learnings from fusion)

All figures are as of commit `41f7bcb5` unless a line says otherwise. A figure marked *own count* was computed for this report from `git log` or from `fusion-workbench/orchestrator-events.jsonl` and is published nowhere else in the repository.

## Question

Six questions frame the article. What was fusion at the beginning? What is it today, after the campaign feature and its current extension? Which turning points occurred, and which experiences caused them? Which metrics can we publish? How capable is fusion compared with human developers? What are the largest challenges of agentic development today?

## Context

The repository documents six and a half months, not eight. Its single root commit is `b05b423a` of 2026-05-04, titled "fusion v2.3.0 — initial public release". Earlier plugin versions (v1.9.3, v1.11.0, v2.0, v2.1) are named in that commit's README and skill texts, and `b05b423a:README-hooks.md` `## Origin` describes the guard as ported from a Go predecessor (`fusion/reactor/pkg/guard/`). No dated record of that pre-history exists in this repository. An article that says "eight months" needs a source for March and April from outside it.

The workbench was not tracked in git until 2026-07-19 (`ca2d016c`), and the event log begins on 2026-07-06. Every measurement of the first two months therefore rests on commit messages alone.

## Analysis

### 1. What fusion was at the beginning

Fusion started as a compliance framework. The first commit calls it a "multi-domain AI agent orchestration framework for Claude Code" with 13 specialised agents, and `b05b423a:docs/philosophy.md` names three load-bearing ideas: "Specialization beats generalists", "Workbench-mediated coordination, not shared memory", and "Compliance over speed". The same document declares it "not an autonomous coding agent".

Enforcement was the centre of the design. A hook inspected every file write, blocked writes to protected paths and decision-governed categories, and put the session into a halt mode after three consecutive blocks, which only a human could clear (`b05b423a:README-hooks.md` `## Concept`). The workflow was a fixed pipeline of shaper, planner, task planner, coder, reviewer and reconciler, wrapped by an orchestrator in a convergence loop of at most five rounds with human approval at spec, plan and ontology edits (`b05b423a:README-agents.md` `## Workflow patterns`). Records lived in one folder per record type, their state encoded in the filename, and the whole workbench was gitignored.

### 2. What fusion is today

Fusion at version 13.5.1 is smaller in ambition and stricter about what it claims. Four properties separate it from the May design.

- **It observes instead of blocking.** Since 2026-08-16 the hooks allow every call and only write a trace (`README-hooks.md` `## Concept`).
- **The unit is the work package, not the pipeline.** One directory holds the brief, its control file and everything the work produced; a checkout holds a package by claiming it (`rules/fusion-workbench-conventions.md` `## Work packages`). Of the 74 packages on disk, 66 are done and 5 dropped; 15 of the done ones ran in autonomous mode (*own count*).
- **State is machine-written.** Since v13.0.0 (2026-10-10) each record is a Markdown narrative beside a JSON control file that only one writer, `bin/fusion-write`, may change. State is never read off a filename.
- **Eleven agents remain**, down from a peak of 16 at v5.5.0 (*own count over* `git ls-tree`). None carries a tool allowlist; scope is prose.

The campaign is the newest layer. It answers a consuming project that runs four to seven checkouts in parallel and lacked planning, overview and steering (package `261108-1924`). One git-versioned record holds the objective, the stop conditions and a lane of packages per checkout; a steering session writes it and holds no package itself (`docs/campaign.md`). It shipped as 13.5.0 on 2026-11-11.

The extension in progress (package `261119-0905`, plan step 10 of 12) lets a peer take its lane's next package unprompted and routes its questions to the steering session, with both sides polling the remote every five minutes. The live trial of 2026-11-22 met 20 of its 31 criteria, failed 6 and left 5 untested (`261121-1826-live-trial-two-checkouts.md` `### 4`). The record route works: three questions were answered centrally, and the peer picked each answer up between 3 min 18 s and 4 min 16 s after the push, with no input. The failures concern what the user is told. Both sessions spoke at every wake although the shipped text says to stay silent, and a reopened peer waited 34 minutes on its own user before arming its watch. The analysis notes that the first failure "may not yield to a text fix alone".

### 3. Turning points

**June: the bus between sessions was built and removed within 17 days.** A message bus with a tmux daemon was introduced on 2026-05-16 (`66bc3bc1`) and removed on 2026-06-02 (`9abba068`), because it "added meaningful surface area without proportional benefit — the user still has to open the second terminal manually". Concurrent sessions exchange records through git since then. The removal commit speaks of about six weeks in production; git shows 17 days.

**July: the workbench was rebuilt around the unit of work.** The user's complaint was a multitude of semantically connected files scattered across the workbench; the decision record calls it "six places for one thing" (package `260716-1847-workbench-umbau`). The outcome was one container per unit of work and a single path resolver. A side lesson arrived the same day: state markers in square brackets are shell-glob metacharacters, and the resulting silent zero-count hit five times in one session (v5.0.0, `79845f5c`).

**August: the guard was measured, and the measurement removed it.** We consider this the central turning point. The guard decided from the text of a shell command which files it would write. In four days of a real consuming project it blocked 17 times; all 17 were false alarms, and it had no real hit (`260805-1830_*_alle-17-guard-blocks-…-fehlalarme.md`). The classifier had grown to 12 923 lines with 21 documented holes (package `260807-0923`, `## Grounding snapshot`). The question was undecidable from the inputs, so the fix was not a better classifier. Four removal releases followed in ten days: the classifier (v6), the branch policy after 24 consecutive false blocks (v7), the protected paths (v8), and the last blocking check (v10). The lesson is written into the rule every agent loads: if a question is undecidable from the inputs a mechanism has, change the mechanism rather than approximate (`rules/critical-stance.md` §4).

**Mid-August: deletion alone did not hold.** Four and a half days after the largest deletion, hook source stood 969 lines above its pre-deletion peak. The finding: "The binding constraint is the rate of addition, not the size of the system" (package `260815-0007`). Eight mechanisms went, each on its own usage data; the issue-tracker mirror, for example, had attempted 215 pushes and completed none. Setup reading fell from 116 782 to 66 707 tokens. Failing tests now bound how much the shipped prompt text may grow.

**September: fusion was cut to a working minimum.** The spec for v11 found that one coding dispatch read 183.8 KiB of instructions while a full session close read 950.8 KiB, and that 26 of 53 sessions ran no production dispatch at all. Its summary is the most honest sentence in the project: fusion "charges a large, fixed, measured cost whose value has never been demonstrated" (`260909-1615_*_spec-cut-fusion-to-a-working-minimum.md` `## Evidence basis`). The work loop, the session history, the closing pipeline and five agents were removed.

**Late September: autonomy was tried on a bounded task and worked there.** Four packages let fusion clear its own defect backlog. The largest took 51 open issues to an end state in 43 commits: 36 fixed, 5 closed on existing evidence, 3 closed as corrections, 7 carried to decisions (package `260922-0906`). The limits showed in the same weeks. A session "stopped three times before its first fix", which led to an explicit autonomous mode per package. A coding agent ran `git reset --hard` and lost an hour of event rows. A closing review filed 9 new defects.

**October: prose that restates code drifts.** The migration command needed 11 releases in three days. Five of them reworded the same passages, because the documentation restated the code's refusal conditions clause by clause (narrative of package `261017-1812`; reported by the research pass, not re-read for this report).

### 4. Metrics we can publish

Three groups are sound. All describe one person's work with fusion on fusion itself.

| Metric | Value | Source |
|---|---|---|
| Commits, 2026-05-04 to 2026-11-22 | 2 503, on 135 active days | *own count*, `git rev-list --count HEAD` |
| Commits touching the shipped tree | 1 500 | *own count* |
| Release tags | 97; 190 version bumps | *own count* |
| Shipped prompt text (agents, rules, skills) | 3 795 lines in May, peak 8 426 at v10, 7 677 today | *own count* |
| Agent dispatches with a measured duration | 1 628; median 7.6 min, 90th percentile 22.5 min, 349 hours in total | *own count*, event log since 2026-07-06 |
| Questions put to the user and answered | 927 | *own count*, `gate_response` rows |
| Defect records per commit, August | 1.37 (443 records over 540 commits) | `260812-0022-where-the-complexity-comes-from-…` |
| Share of defects that are prose contradicting the mechanism | 44 % of a sample of 90 | same |
| Gap between commits in autonomous sessions | median 18.6 min, 90th percentile 139.8 min | `261109-1515-commit-cadence-of-autonomous-sessions.md` |
| Smaller model on the audit task | 8 found, 16 wrong, 13 missed, at 26 % of the tokens; session model 19 found, 3 wrong, 2 missed | `260923-0800-reconciler-haiku-versus-session-model.md` (one run each) |

Three things cannot be published because they were never recorded. The event log carries no token or cost field. Review verdicts are free text; only 13 of 160 review rows state one. No measurement compares fusion against plain Claude Code on the same task.

### 5. Fusion compared with human developers

We cannot answer this from the project's data, and the article should say so. No record in the workbench or the docs compares fusion with a human developer or a human team, and no baseline task exists that both performed.

What the data supports is narrower. One person shipped 1 500 commits to a system of this size in 135 active days. That figure describes throughput under fusion; it says nothing about how long a human team would have needed, and commit counts of agents and humans are not comparable units. The quality signals cut both ways. Fusion cleared 51 open defects in 43 commits within one working day. The same system produced 1.37 defect records per commit in August, and each closing review of an autonomous package filed new defects (7 after the first, 9 after the fourth).

An honest framing for the article: fusion multiplies one experienced developer's throughput on well-specified work, and that developer remains the source of direction and of every ruling. **Inference:** the 927 answered questions suggest the human is the pacing resource, which is the problem the campaign addresses. A real comparison would need a task set solved by both sides with defects counted by one reviewer.

### 6. The largest challenges today

1. **An instruction in a prompt does not enforce anything.** A "MUST" lost to task pressure in May, and in November both campaign sessions spoke at every wake against explicit text. Every fusion scope rule is prose.
2. **Agents approximate questions that have no answer.** The guard consumed 12 923 lines before anyone asked whether its question was decidable.
3. **Systems built by agents grow faster than they are pruned.** Addition is cheap for an agent; only a failing bound stopped it.
4. **Text and mechanism drift apart.** The largest defect class is prose contradicting code, and the migration releases repeated it.
5. **The value of process is unmeasured.** Costs in bytes and hours are known; the benefit of reviews, records and ceremony has never been demonstrated in this project.
6. **Review does not converge by itself.** Each pass finds new defects, a share of them in text the previous pass wrote.
7. **Coordination across parallel sessions is unsolved.** The record route works over git; attention, silence and recovery after a restart do not yet.
8. **Quality depends on the model.** The smaller model was cheaper and wrong twice as often as it was right.

## Recommendations

1. We recommend building the article on the guard story as its spine. It carries the three transferable lessons (measure, check decidability, remove) with the strongest numbers.
2. State the human comparison as an open question and describe the experiment that would answer it. A claimed multiplier without a baseline would contradict the article's own thesis.
3. Decide the article's language and readership before drafting. This report is English because the project's artefact language is English; a publication draft is the `document-editor`'s deliverable and needs a named language.
4. If the article is to carry cost figures, add a token field to the event log first and collect four weeks of data.

## Open Questions

- [ ] Which source documents March and April 2026, so that "eight months" holds?
- [ ] Are the 113 commits under the author name `k1` (three machine-local addresses) the same person as the main identity? The event log shows one person; git alone does not prove it.
- [ ] Should figures from the consuming projects (krk and the project with four to seven checkouts) appear, and may they be named?
- [ ] The October migration account and the six consultation reports were summarised by a research pass and not re-read line by line for this report.

## Sources

- `git log`, `git tag`, `git ls-tree` at `41f7bcb5`; `git show b05b423a:{README.md,README-agents.md,README-hooks.md,docs/philosophy.md}`
- `fusion-workbench/orchestrator-events.jsonl` (9 545 rows, 2026-07-06 to 2026-11-22, 195 sessions, 4 checkouts)
- `rules/critical-stance.md` §4 and §5; `rules/fusion-workbench-conventions.md`; `README-hooks.md` `## Concept`; `docs/campaign.md`
- Work packages `260716-1847`, `260807-0923`, `260815-0007`, `260816-1741`, `260909-1700`, `260918-1048`, `260921-1709`, `260922-0906`, `260922-0137`, `261108-1924`, `261119-0905`
- Records: `260805-1830_*_alle-17-guard-blocks-…-fehlalarme.md`, `260807-0825_*_should-the-guard-predict-shell-writes-or-enforce-them.md`, `260909-1615_*_spec-cut-fusion-to-a-working-minimum.md`, `260812-0022-where-the-complexity-comes-from-and-what-would-have-to-go.md`, `260909-1047-analyst-size-versus-bookkeeping-across-three-projects.md`, `261109-1515-commit-cadence-of-autonomous-sessions.md`, `260923-0800-reconciler-haiku-versus-session-model.md`, `261121-1826-live-trial-two-checkouts.md`
- Commits: `66bc3bc1`, `9abba068`, `79845f5c`, `ca2d016c`, `ba7ccdaf`, `75980730`, `60c9cd87`, `56321957`
