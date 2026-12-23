# Fusion — Why It's Built This Way

Fusion is a plugin for Claude Code. One session does the work, from the request to the commit, and what a later reader needs (decisions, defects, plans, the state of larger work) is kept as files in the project. Specialized roles are there when a piece of work needs one.

It solves two problems. A project forgets: why a choice was made, what was found and left open, who is working on what. Files under `fusion-workbench/` hold that, across sessions, people and checkouts. And a model's working context is limited: work that would fill it, or that needs a fresh reader, goes to a role with its own context and a narrow prompt.

This doc explains *why* fusion is shaped the way it is and *how* a session runs behind the scenes. For hands-on install and usage, see `README.md`.

## Why it's built this way

**1. One thread by default, a role when it pays.** Dispatching a role has a cost: it starts without the context the session already has, reads its own instructions, and returns a report somebody has to check. For ordinary work that costs more than it brings, so the session does the work itself. A role runs when its separate view is the point: a reviewer that did not write the change, a planner for work over several packages, an auditor that compares the records with the project. Each role has a tight scope in its prompt: a reviewer never edits what it reviews, a `data-implementer` cannot edit Go.

**2. Coordination through files, not shared memory.** Sessions, people and roles share no context. What they need from each other is written under `fusion-workbench/`: plans, issues, decisions, reviews. So runs are **interruptible** (close the session mid-flight and the next one reads the workbench and resumes), **auditable** (what was decided, and why, is on disk), and **resumable across people** (a new contributor reads the workbench and picks up where the project is, not just where the code is).

**3. Traceability is a first-class output.** Every plan, decision, issue and review lands on disk as plain markdown you can read directly — no tool needed to see what the project decided last month or which review filed which issue. Three user surfaces feed and read that trail. `/fusion:memo` captures personal notes and todos into a per-person log. `/fusion:wp` files an idea as its own new work package, and it is the one surface a user files such a package from; the package then waits in the store until somebody promotes it. `/fusion:cadence` writes a per-day activity log from git and the workbench and digests it into three ranked lists: what was touched since yesterday, what the last seven days were about, and which themes recur on the most days. Fusion suits projects where *what you decided* and *what you did* matter as much as *what you shipped*.

**4. Observation, because enforcement was tried and measured.** A hook layer sees every write an agent makes. It **blocks nothing**. What it produces is a trace — one row per write-tool call, naming the tool and the file, in a log the monitor renders live — and a diagnostic when a project's own configuration file is broken or names something fusion has retired.

It was built the other way first, and this principle is what the measurements left. A **protected-path deny** held a list of files agents could never write; across roughly 450 records in fusion's own project and its largest consumer there was no instance of the failure it existed to prevent, and it cost 53 records in one project that exist only because agents could not write files that project owned. A **decision-governed deny** let a project name its own binding areas and blocked writes into them, escalating to a halt after three blocks; not one measured installation ever configured such an area, and all 50 recorded blocks in the larger consuming project read "Protected path" rather than a decision of its own. A **branch policy** read the text of a shell command to decide whether it was about to move HEAD; in one afternoon it produced 24 consecutive false blocks against the agents' own verification commands and no true positive, because the question it asked cannot be decided from a command's text.

Each removal is written up with its figures rather than quietly dropped, and the write trace and the diagnostic are what survived the arithmetic: they answer questions that are decidable from what a hook can actually see. Drift is caught by tests, reviews and reconciliations, which read what landed — not by a pre-check guessing at what a call is about to do.

**5. One framework, many project shapes.** The `state-auditor` takes a **domain parameter** at dispatch: `code | data`. It picks that agent's ground-truth protocol; Same plumbing, different priorities — `code` favours user-visible features and bugs, `data` favours schema and ontology integrity. This lets fusion run on a Go monorepo and on an ontology project without a fork.

## How a session runs

You say what you want. The session reads the code, plans, edits, tests, commits each finished piece and reports once. It asks only where the answer is yours, and it goes on without asking until the request is met. Most of its instructions fit in one short prompt; the rules for roles, work packages and campaigns are separate files, read only when their trigger applies.

**Whether larger work is still on course** is checked when you ask for a reconciliation. Three questions are read:

- **Evidence base** — does the work match what we said we were building on?
- **Brief** — does it move toward the stated outcome?
- **Reachability** — is that outcome still reachable given what we've learned?

If all three hold, the work continues or closes cleanly. If something is off, the choice is yours: try again, revise the goal, revise the assumptions it was built on, or accept a bounded stop — the goal is judged unreachable, and what was learned along the way is the result.

That last option matters because the **brief is revisable** — a stated outcome that can change mid-work when the assumptions turn out wrong or the world moves, not a fixed target to push against until it breaks.

A unit of work is a **work package**: one directory in the project's `work-packages/` store, holding the record that carries its brief and its state, and everything the package produces. Most sessions never need one. When you have several units of future work, you file each as a work package and claim one. Nothing ranks them. `README.md` owns the operational detail.

## What fusion is not

- **Not unattended.** Fusion asks before destructive operations, structural ontology changes and unclear instructions, and pushes only when you say so.
- **Not a replacement for human review.** The `reviewer` reads a change when a trigger applies; the human still owns the final merge.
- **Not project-specific.** Every agent is project-agnostic. Domain knowledge lives in the consuming project's `./rules/` (fusion-agent rules) and `.claude/rules/` (project-wide rules) — the module ships nobody's assumptions.

## Where to read more

- `README.md` — install, setup, first session, best practices, configuration.
- [`working-model.md`](working-model.md) — how the working model operates: the ordinary session, the work package's life, when a role runs, what you are asked, and the hooks (the "how" companion to this "why").
- `README-agents.md` — the full agent reference (scope, inputs, outputs, when to invoke).
- `README-hooks.md` — the compliance guard in detail.
- `CLAUDE.md` — layout, release process, troubleshooting (for fusion's own developers).
- `rules/fusion-workbench-conventions.md` — workbench layout, the work-package grammar, and the issue/planning and decision marker vocabularies.
- Run `/fusion:help` inside Claude Code for an interactive explainer.
