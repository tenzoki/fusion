# Fusion — How the Working Model Operates

This is the *how it works in practice* guide. It walks through the shape of a fusion session — the flow from request to result, the unit of work, the points where you are asked, and the hook layer that traces every file write.

For *why* fusion is built this way, see [`docs/philosophy.md`](philosophy.md). For install and hands-on usage, see [`README.md`](../README.md). This doc sits between them: it explains the machinery you'll steer.

## 1. The ordinary session

You start a session, say what you want, and one thread does it: it reads the code, plans in its head or in a few lines of chat, edits code and data, runs the tests, commits each finished piece and reports once at the end. It does not ask whether to go on, and it pushes only when you ask.

- **It asks** where the answer is yours: the goal is unclear, two requirements contradict each other, or a choice has consequences you would want to weigh. It always asks before the acts listed in section 4.
- **It records** a decision when a later reader would otherwise have to work it out again, and files an issue for a defect it found and did not fix. Most tasks need neither; the commit message is the record.
- **It starts without setup.** At session start a hook prints the paths, the claimed work package and the project's own rules. `/fusion:setup` is needed once per project.

Everything below is for work that is larger than one session, or that you want done by another role.

## 2. The work package — one unit of work

A **work package** is one bounded unit of work: something somebody is going to do, or has decided not to. It is defined by three things: a **brief** (the outcome you're aiming for), its **evidence base** (what you know going in — the assumptions and facts the work builds on), and its **artefact** (what the work produces). When those three hold together, the package is done.

**One directory per package, and no marker on any name.** A package lives at `fusion-workbench/work-packages/<stamp>-<slug>/` and is a pair: its **narrative**, the Markdown file of the directory's own name, `<stamp>-<slug>.md`, and its **control file**, `package.json`, beside it. Everything the package produces lands in the same directory. The narrative holds the brief and nothing that decides state:

```markdown
# split the manifest loader from the validator

## Directive

…
```

The state lives in `package.json`, which only the codec writes, through `bin/fusion-write`, and never a hand. Each field has one subcommand ([`rules/fusion-workbench-conventions.md`](../rules/fusion-workbench-conventions.md) `## Work packages`):

| Field | What it says | Written by |
|---|---|---|
| `status` | one of five values, below | `claim`, `release`, `transition` |
| `claim` | which checkout holds the package: `checkout_id`, the person beside it, the time | `claim`, cleared by `release` and by a pause |
| `mode` | `ordinary`, or `autonomous` with the record holding your words as its source | `set-mode` |
| `depends_on` | the packages that must reach a condition before this one may start | `set-dependencies` |
| `active_documents` | the spec and the plan the work runs on, each bound at the revision accepted | `adopt-plan` |
| `domain`, `filed_by`, `origin` | set once, when the package is filed | `create` |

`status` takes five values and there is no sixth:

- **open** — nobody is working on it.
- **claimed** — a checkout is working on it now, and `claim` names which.
- **paused** — set aside deliberately, not abandoned, expected back. The claim is cleared, and the narrative says what it is waiting for.
- **done** — the work landed. The claim may stay, naming who did it.
- **dropped** — no longer live; the narrative says why, citing the package that replaced it or the reason.

`done` and `dropped` are terminal, and the codec refuses any move out of them. If work needs to continue, you file a new package that cites the old one. `paused` is the one live value a package comes back from, and it comes back by being claimed.

**Two design choices are worth knowing, because everything else follows from them.** One directory per package rather than one list file, so two checkouts adding work at the same time merge with no conflict. And the state in a control file rather than in the filename, so a state change rewrites `package.json` instead of renaming anything, and every citation of a package stays valid for the package's whole life.

**`claimed` names a checkout, and that is what stops two people doing one job.** The value compared is the eight hex characters `bin/fusion-identity` prints for this checkout, never the person beside them — two checkouts of one person carry one git identity, so the person alone cannot answer whose claim this is. `bin/fusion-write` refuses a claim of a held package, and a release or a finish by any checkout but the holder. The one way past a held claim is a takeover, `bin/fusion-write claim --take-over-from <checkout> --source <JSON>`, sent only on the user's explicit word naming the package, its holder and the new one, and recorded in the package's `provenance.claim_transfers` (`rules/orchestrator-packages.md` `## Operations`). Across checkouts the collision is detected and not prevented: two checkouts that both pull, both see `open` and both claim will conflict on `package.json` at the next merge, and whoever loses the race picks another package.

**`depends_on` carries the edges you ruled on, or that your `autonomous` mode ruled on for you**, each naming another package and a condition, and an entry asserts one relation and no other: the named package must reach that condition before this one may start. `terminal` is met at `done` or `dropped`; `succeeded` asks more, `done` with an accepted evidence record. A `paused` target has reached neither, so the entry stays live and a paused package blocks every package naming it. Every other citation the package carries (a record it rests on, a decision that binds it, work it merely touches) stays in the narrative's prose, which orders nothing. A helper may read the store and *report* an order over the `depends_on` edges; that report is a report, and you override it wherever you want to. The helper is `$FUSION_PLUGIN_ROOT/bin/fusion-work-order`, and everything it prints — which packages are ready, how deep each one sits, what each blocks, the entries that name no package and any cycle — is that report and nothing more. No agent asserts a ranking.

**`active_documents` names what the work runs on** — the spec or plan in force, bound at the exact revision you approved — and it is empty until one exists. Whoever makes a spec or plan the one this package runs on adopts it in the same act, which for a session is the moment you approve the plan; no pass maintains it afterwards, because a field somebody else is supposed to keep up to date is a field that drifts. It has two readers: you, looking at the package and seeing what it is being built from, and the closure step, which judges that plan's `## Where this work stops` clause by clause when the package finishes and puts every clause it could not show to hold to you.

**`autonomous` mode is your standing answer to the approvals about the solution**, and `ordinary` is the default. It stands on your word and is written only on it, its source citing where your words are: by `/fusion:wp` from your own words, or by the orchestrator in the turn of a filing or a claim. A mode you state for the session reaches every package this session files, claims or takes over after it, your sentence copied into each package's narrative, until you state another; saying `ordinary` mid-session also sets the package this checkout holds back to `ordinary` at once, unless you say to keep it. It never reaches a package another checkout holds. It is never inferred from the brief's prose, however plainly that prose says "just do it". Which approvals it answers, and which it never does, is section 4 below; the field on one package never rules on another package's state.

### How a package comes into existence

**You file it, or an agent does within the work you commissioned.** `/fusion:wp <one line>` writes the narrative — a title and one paragraph — and files the pair at `open`, and a title plus one paragraph is the whole minimum ([`skills/wp/SKILL.md`](../skills/wp/SKILL.md)). Telling the session in chat to file one does the same: it writes the package in that shape, with your words as the brief, and the package is yours. The cheapness is the design: a package that costs more to write than a note is a package nobody writes. An agent may file one too, while decomposing a package it was dispatched for: its `filed_by` names the agent, its `origin` that package, and filing it grants no right to run it. A defect an agent finds is still an issue, and a choice point is still a decision record; neither becomes a work package by being routed through here.

**What the session does to the store, it does at your word.** Claiming, releasing, pausing, finishing, dropping, splitting one package into several and merging several into one are operations it performs once you have said so, one confirmation per operation on that package, each through `bin/fusion-write`.

**A request needs no package at all.** Most sessions are one task told to the session directly; the work-package store is what you reach for when you have several units of future work whose order is not obvious. Where a session *is* working a claimed package, its basename rides every dispatch, which is what lets the monitor say what this session is doing.


**The idea-to-work path**, from filing to claiming:

```
/fusion:wp …             you file the package, always at status open
       ↓
you read the store       and pick the package worth doing. Nothing ranks it
       ↓
the session claims it    status open → claimed, claim naming your checkout,
                         on your word
       ↓
the session works it     itself, or from a written plan if the work spans
                         several packages
```

Section 6 walks that path step by step, beside a code session that never touches it.

## 3. When another role runs

Each role runs on a trigger, or when you name it. The triggers are in [`agents/orchestrator.md`](../agents/orchestrator.md) `## When to read more`.

- **implementation-planner** writes a plan when the work spans several packages or checkouts. The plan lists ordered steps and says where the work stops. You approve, change or cancel it; then the session carries it out itself, step by step.
- **requirements-designer** writes a specification when a request is too unclear to plan and you want it written down. Otherwise the session clears it up with you in chat. A work package is a valid request to it; it reads the package and writes no byte of it.
- **reviewer** reads a diff before a release, when you ask, or when a change touches authentication or secrets, deletion or migration of stored data, locking or concurrency, or an interface or file format others depend on. It files findings as issues; the session checks each one before it changes anything.
- **state-auditor** compares the records with the project when you ask for a reconciliation.
- **analyst, consultant, document-editor, policy-curator**, and the two implementers run when you name them or ask for their kind of work.

A role gets only what its prompt says, returns a report, and never asks you directly: its questions come to you through the session. How a role is dispatched and its return read is [`rules/orchestrator-roles.md`](../rules/orchestrator-roles.md).

### Reconciliation

Nothing checks the records on a schedule. A reconciliation you ask for reads three questions about what has landed:

1. **Evidence base** — does the work still match the assumptions it was built on?
2. **Brief** — does it move toward the stated goal?
3. **Reachability** — is that goal still reachable, given what we've learned?

If all three hold, the work continues. If not, you choose: try again, change the goal, change the assumptions, or stop with what was learned as the result. The goal can change mid-work when the facts turn out different, instead of being a fixed target you push against until something breaks.

## 4. What you are asked

The session asks before:

- a **structural change to an ontology or schema**: adding, removing or merging top-level entities, relations or definitions,
- **destructive operations**: deleting data, deleting files your request did not imply, removing a feature,
- **writing outside the project**,
- acting on an **ambiguous request**,
- carrying out a written **specification or plan**.

A work package in `autonomous` mode (section 2) answers the questions about the *solution* of that package: the plan, the choices, its claim and its finish. It does not answer the first four of the list above or the approval of a specification. The session files an open decision with the question, skips that part and goes on; you answer the decision afterwards.

In a campaign lane, questions go to the steering session instead ([`docs/campaign.md`](campaign.md)).

## 5. The hooks

A **hook layer** watches *file writes*. It runs on every edit an agent attempts, and it blocks none of them. Two things come out of it:

- **A write trace.** One row per Write, Edit, MultiEdit or NotebookEdit call, naming the tool and the file, appended to `fusion-workbench/.guard-state/events.jsonl`. That log is what the monitor's panel renders live, and it is the only record of what the write surface did.
- **A configuration diagnostic.** When the project's `fusion.json` cannot be read, or its root still carries a file or a key fusion has retired, you are told on every guarded tool call until it is fixed. The repetition is deliberate: a setting that is inert *and* silent leaves you believing it is in force.

**Shell commands are not read at all.** The guard does not try to work out from a command's text what it is about to do. That question is undecidable, and two policies that asked it — one predicting which files a command would write, one predicting whether it would move HEAD — were built and then deleted. `Bash` still reaches the hook, for the diagnostic alone, and an innocuous shell call in a correctly configured project writes no guard state whatsoever.

**Nothing blocks a write, and nothing can.** Four mechanisms once did or once warned, and all four are gone, each on its own measurement: a **protected path** list until 2026-08-12, whose files were put back if they changed by any route; **churn**, a per-file edit count that only ever warned, until 2026-08-15; and on 2026-08-16 the **decision-governed deny** at high sensitivity together with the **halt** it escalated to after three consecutive blocks. A halt flag left in an older project's state file is inert, and `/fusion:setup` offers to delete it. See [`README-hooks.md`](../README-hooks.md) for what each was and the figures that removed it.

The one thing left to configure is not the guard either: `citations.extraPaths`, in your project's `fusion.json`, which names the non-Markdown files fusion's citation helpers should read. See the README's [Configuration](../README.md#configuration).

## 6. Two worked walkthroughs

The first is one code session from request to commit. The second is the work-package path: an idea filed today and claimed weeks later.

### 6a. One code session, from request to commit

1. You say: *"Add rate-limiting to the API and cover it with tests. 100 requests per minute per key, not per address, because our clients share addresses."*
2. The session reads the API code, adds the middleware, the setting and the tests, and runs them. Every write passes the hook layer, which records it, so the monitor shows the edits as they happen.
3. You made a decision a later reader could not derive from the code. The session records it as a short decision file, with your words as its source.
4. It commits code, tests and the decision together, under the commit lock.
5. It reports: what now holds, how it was checked, and what is still open.

Had the change touched the authentication code, the session would have had the diff reviewed before it reported.

### 6b. From an idea to a claimed work package

The same store, at a slower speed. Nothing here is executed, nothing is committed, and the steps can sit weeks apart.

1. **You file the package.** Mid-session you notice something worth doing later and type `/fusion:wp split the manifest loader from the validator`. A new directory appears at `work-packages/<stamp>-split-manifest-loader-from-validator/`, holding a narrative of the same name — a title and one paragraph — and its `package.json` at `open`, no marker on any of them. That is all that happens: the workflow files packages and never reads the store back, so nothing ranks or reshapes what you just wrote.
2. **Nothing ranks it.** An order over the store is yours to hold. What a helper may do is *report* an order over the `depends_on` edges as the store carries them, with cycles named — and you override that report wherever you want to.
3. **You read the store.** The packages stand side by side on disk, each status in its `package.json`; `bin/fusion-work-order` lists them with theirs. A package holding several jobs wants **splitting first**, because everything downstream takes a package whole — a spec written from a dozen observations covers one of them and leaves the rest unread. Splitting needs your word for that package.
4. **You claim it.** The session runs `bin/fusion-write claim`, which sets `claimed` and names your checkout, on your say-so and in one call. From that moment the session holds the package's basename and puts it on every dispatch, so the monitor can say what this session is doing.
5. **It is worked.** The session does the work, from a plan if it spans several packages. When the last step is done it offers to finish the package: it checks the plan's stop conditions, sets the package to `done` and commits.

None of steps 1 to 3 writes anything but the work-package store, so they are safe to walk in the middle of a running session. Filing a package disturbs nothing that is in progress.

## 7. Where to go next

- [`docs/philosophy.md`](philosophy.md) — *why* fusion is built this way (the design ideas behind the unit of work, file-based coordination, and observation over enforcement).
- [`README.md`](../README.md) — install, setup, your first session, best practices, configuration.
- [`README-hooks.md`](../README-hooks.md) — the hook layer in full: what it traces, the one project setting, and the account of every check that was removed and the measurement behind it.
- [`rules/fusion-workbench-conventions.md`](../rules/fusion-workbench-conventions.md) — the exact workbench layout, the work-package grammar, and each record kind's states and the operations that move them.
- Run `/fusion:help` inside Claude Code for an interactive explainer.
