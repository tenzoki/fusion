# fusion

A plugin for Claude Code that keeps a project's work traceable. One session does the work from the request to the commit. It records the decisions and defects worth keeping as files in the project, and calls on **11 specialized agents** (the session itself and ten roles for planning, implementation, review, analysis and documents) only when you ask for one or the work needs it. You decide where the decision is yours, and a hook layer traces every write.

See [`docs/philosophy.md`](docs/philosophy.md) for why it's built this way, [`docs/working-model.md`](docs/working-model.md) for how a session runs (the work package's life, what you are asked, and the hooks), and [`README-agents.md`](README-agents.md) for the full agent reference.

## Install

### Recommended — HTTPS installer

No git, no SSH, no marketplace cache:

```bash
curl -fsSL https://raw.githubusercontent.com/tenzoki/fusion/main/install.sh | bash
```

This downloads fusion over plain HTTPS into `~/.fusion` and installs a `fusion` launcher that loads the plugin straight from that folder. It sidesteps the three ways the marketplace path breaks for end users: it never clones over git, it doesn't rely on Claude Code's plugin cache, and uninstall is a plain `rm -rf`.

```bash
fusion              # start a session
fusion --update     # re-install the head of main into ~/.fusion, then restart the session
fusion --uninstall  # remove ~/.fusion and the launcher
fusion --where      # print the install dir
```

**Which copy am I running?** `fusion --where` names the folder; `grep '"version"' "$(fusion --where)/.claude-plugin/plugin.json"` its version. Inside a session, `grep '"version"' "$FUSION_PLUGIN_ROOT/.claude-plugin/plugin.json"` names the copy that session actually loaded. On the default ref the version names the last release, and the tree can be newer.

A release reaches your machine only when you run `fusion --update` and then restart Claude Code; nothing updates `~/.fusion` on its own, and nothing tells you a newer release exists. A running session keeps the copy it started with.

Overrides: `FUSION_REF` (git ref, e.g. `FUSION_REF=tags/v14.0.0` to pin a release; not every release has a tag, and `git tag` lists the ones that do; the default is the head of `main`, which is what `fusion --update` fetches), `FUSION_HOME` (install dir, default `~/.fusion`), `FUSION_BIN` (launcher dir, default `~/.local/bin`). `fusion --update` does not remember them: set them again on each update, or run the installer with them.

**Upgrading from v13?** In v14 the session does the work itself. Roles such as the planner and the reviewer run on a trigger or when you ask. It asks no question after each commit and pushes only when you ask. No data migration is needed; restart running sessions after the update. [`docs/upgrading-to-v14.md`](docs/upgrading-to-v14.md) is the note.

**Upgrading from v12?** v13 moves every record's state out of Markdown into JSON control files beside it (`package.json`, `<name>.record.json`), written only through `bin/fusion-write`; the text stays Markdown. Every agent stops at Setup on a v12 workbench until `/fusion:migrate` has converted it, which needs Node 20.12.0 or later and asked one question on each real workbench it was measured on. Every installation that writes a migrated workbench must be on v13 first, since nothing detects one that is not. [`docs/upgrading-to-v13.md`](docs/upgrading-to-v13.md) is the procedure, the multi-checkout order and the documented limits.

**Upgrading from v11.11.2 or earlier v11?** v12 renamed, and the window it left for the old names closed at 13.0.0. Seven agents took their PRIOR/Fusion names — `shaper` becomes `requirements-designer`, `planner` `implementation-planner`, `coder` `code-implementer`, `ontocoder` `data-implementer`, `reconciler` `state-auditor`, `editor` `document-editor`, `curator` `policy-curator` — and the old names stop resolving: `fusion coder` or `Agent(fusion:coder)` aborts at startup, and since 13.0.0 a plan step whose `Executor:` names one is no longer aliased. Three workbench stores were renamed, `circles/` to `work-packages/`, `planning/` to `plans/` and `shared/consult/` to `shared/consultations/`. Until 13.0.0 the old directories were read beside the new ones; since then they are not read, and `/fusion:setup` refuses a workbench holding one. **Run `/fusion:migrate` right after the update**, commit the renames as one commit, then run it again, push, and have the other checkouts pull: it renames the directories, rewriting no record, then on a yes migrates the records to JSON control, which rewrites live narratives; repairs are optional. The dispatch parameter `**Item:**` is now `**Work package:**`, and `OUT_BACKLOG`/`SCAN_BACKLOG` are `OUT_PACKAGES`/`SCAN_PACKAGES`. One silent case: a `rules/context-manifest.yaml` naming an old agent in its `agents:` does not load that unit for the new name, so rename them there. A workbench still in a pre-v11 shape converts at the `v11.11.1` tag first. `docs/upgrading-to-v12.md` is the note.

**Upgrading from v11.0, v11.1, v11.2 or v11.3?** v11.4 removes one command. The name `log-activity` stops resolving: `/fusion:cadence` now writes the activity log itself and then digests it, so one command does both and the log is never stale. Type `/fusion:cadence` where you typed the old one. Two things change in the digest you get back: recurring themes are ranked by how many distinct **days** a theme appears in rather than how many sessions, and the `**Covers:**` line is gone, because the merged command reads the record it wrote rather than the session-history files, so who wrote them is no longer an input — the digest names no writers, in any window. `/fusion:cadence` now halts when there is no workbench above your working directory instead of writing a log into whatever directory you happened to stand in. Nothing in your project is rewritten and there is nothing to migrate; an existing `activity-log-<checkout>.md` is refreshed in place. `docs/upgrading-to-v11-4.md` is the note.

**Upgrading from v10.26?** v11 is a cut, and the first release since v9 that asks you to do something. Five agent names stop resolving — `taskplanner`, `playmaker`, `bugfixer`, and `coderev`/`ontorev`, merged into one `reviewer` that takes a `**Review domain:**` line — taking the roster from 15 agents to 11. The Circle becomes the **work item**: one directory per unit of work, holding the item's record and everything the item produces, no marker on either, its state a `**Status:**` head field of `open`/`claimed`/`paused`/`done`/`dropped` and its holder a `**Claim:**` field naming a checkout. **If your workbench was mid-work at the upgrade and still holds a live Circle record, run `/fusion:migrate`** — until you do, every record a session files lands in the shared store instead of inside its item, and nothing says so; `/fusion:setup` now detects that shape and refuses to run until it is converted. The Turn loop, the Turn budget, the session state file and the live dashboard file are gone, the session history store is closed to new writes, and the `next` and `direct` commands left with the Circle. The end-of-session pipeline became five commands you type by name — `/fusion:reconcile`, `/fusion:archive`, `log-activity` (merged into `/fusion:cadence` at v11.4), `/fusion:curate`, `/fusion:post` — so `/fusion:cleanup` is commit and push and nothing else, with its `--only` and `--skip` selectors gone; `/fusion:check` is new and runs the periodic checks `/fusion:setup` used to run inline. `orchestrator.maxTurns` and `orchestrator.dispatchMinutes` are retired leaves in `fusion.json`, and a project root still carrying `fusion-guard.json` should delete it and copy nothing across — the reverse of what the v10 note said, because the setting that note rescued has since been retired outright. `docs/upgrading-to-v11.md` is the note.

**Upgrading from v10.25?** v10.26 hands a dispatched agent a wall-clock stopping time. Seven agents (`coder`, `ontocoder`, `bugfixer`, `reconciler`, `coderev`, `ontorev`, `curator`) receive one line saying when to stop where they stand; an agent that reaches it hands back what it finished together with what it did not, and the orchestrator continues that work in a fresh dispatch at the same place. Nothing is killed when the clock runs out — the bound is requested and never enforced, so an agent that ignores it behaves exactly as it did before. `orchestrator.dispatchMinutes` (default 20) was the number that fed it. **All of that was retired again after v10.26**: no dispatch carries a stopping time, every dispatch runs to its natural end, and a project still declaring the setting gets one advisory naming the leaf. `bin/fusion-events dispatches` is new and stays — it says how long each dispatch ran, against a threshold the reading itself sets. One v10.25 defect closes: the message half of `/fusion:cleanup` wrote nothing on the pipeline path, only under `--only forum`. Nothing in your project is rewritten and there is nothing to migrate. `docs/upgrading-to-v10-26.md` is the note.

**Upgrading from v10.24?** v10.25 puts a message between two checkouts of one project: a session that ends offers to leave one short note in the repository, and `/fusion:news` shows you what arrived, read out of a fetched ref with your working tree untouched, before you decide whether to pull. Neither half exists until you run `fusion --update` and restart the session once, because a session reads its command roster and its helpers at start and never re-reads them; the command says exactly that when it meets the miss. `/fusion:cleanup` still stops exactly once, so a run you walk away from still completes everything but one answer, but that stop now asks two questions: `--skip claude-md` therefore leaves no message at all and `--dry-run` puts no draft. `orchestrator.dispatchMinutes` joins the configuration loader with a default of 20 and is printed by the `fusion-turn-budget` helper, though nothing reads the value yet; both the leaf and that helper were retired after v10.26. One defect ships open: where `fusion-workbench/` is not tracked in git the reading command answers "nothing new" forever and no state says why, so read an empty answer there as unmeasured. Nothing in your project is rewritten and there is nothing to migrate. `docs/upgrading-to-v10-25.md` is the note, and `docs/messages-between-checkouts.md` is the page on how the message works.

**Upgrading from v10.23?** v10.24 checks a record's citation form at the moment it is written: any `.md` landing in your workbench goes through the same citation grammar the gates use, and a retired spelling comes back to the agent that wrote it, on the lines that call wrote. It reports, blocks nothing and rewrites nothing. `bin/fusion-citation-check` gains one figure, `unrewritable-violations=`, and a per-row `unrewritable`/`rewritable` column, so a project whose build gate sits red on this class can tell the half a human may repair from the half nothing is allowed to touch; no existing key, verdict or exit code moves. `bin/monitor` takes port 0 and can write the URL it bound to a file, and the orchestrator's temporary commit-message path now carries the session id, so two projects' sessions stop sharing one. One defect ships open: under load the git helper reports a timeout as "not a git repository", so read a quiet review-coverage or staging line on a busy machine as unmeasured. Nothing in your project is rewritten and there is nothing to migrate. `docs/upgrading-to-v10-24.md` is the note.

**Upgrading from v10.20, v10.21 or v10.22?** v10.23 registers the checkout: on your next `/fusion:setup` it writes itself one file under `fusion-workbench/shared/checkouts/` and asks once what to call it, four display sites render that name where they rendered eight hex characters, and `bin/fusion-events presence` counts two git identities one person has registered as one person. Four personal log files change their name from your login to the checkout identifier, and the skill that writes each one renames an existing file on its next run. Three rules move: a resolution line cites a heading and an answered decision names who ruled, a store segment inside a fenced code block is now reported, and a reconciliation pass reports a located answer instead of moving the marker. Setup also says how far behind its upstream your checkout stands. `docs/upgrading-to-v10-23.md` is the note; 10.21 and 10.22 have none of their own, and `git log v10.20.0..v10.22.0` is the record for those.

**Upgrading from v10.14?** v10.20 changes how a record is cited: by its storeless basename, `YYMMDD-HHMM_*_<topic>.md`, with a store segment now reported as a violation. `bin/fusion-citation-check` is new and prints a `verdict=` line over your own corpus, which `/fusion:cleanup` repeats in its report (`helper-missing` until `fusion --update`). Nothing in your project is rewritten; the one-shot sweep is yours to run after reading its `--dry-run` census. `docs/upgrading-to-v10-20.md` is the note.

**Upgrading from v10.7?** v10.8 through v10.14 are the bookkeeping-cost releases. The mechanical event rows (`task_start`/`task_done`/`commit`) are machine-written by the hooks and the commit lock, with identity and `session_id` on every line; `/fusion:cleanup` runs incrementally off per-checkout anchors (the curator's full pass stays reachable with `--full`); the review cadence is one pass per Circle, at its closure, scoped by the coverage tiling; and dispatches carry roughly a third less conditioning after the style diet and the rule-audience moves. Setup offers a one-time stilwerk refresh. Nothing is rewritten and there is nothing to migrate. `docs/upgrading-to-v10-14.md` is the note (`docs/upgrading-to-v10-8.md` has the event-row detail).

**Upgrading from v10.6?** v10.7 is a defect-closure release: nothing is removed and nothing at your project root changes. What you can see: the reconciler's verdict set gains `directive-partially-met` and the recommendation `state Directive`, and the Rebalance gate now fires on every verdict but `coherent`; a `fusion.json` still carrying a `churn` key gets an advisory until you delete it; `bin/fusion-session-domain` is new and `bin/fusion-identity` halts when `git` is unreachable. Nothing is rewritten and there is nothing to migrate. `docs/upgrading-to-v10-7.md` is the note.

**Upgrading from v10.3?** v10.4 arms three blocking gates — over workbench citations, over a live plan's stopping section, and over the committed `hooks/dist/` — and all three run in fusion's own test suite, not in your project. What can reach you is one halt: the shaper's `**Initiated by:**` audit line is now required on every portfolio-activation run, including one you start yourself. `analyst` also gains a project-local rule pattern, so `./rules/analyst-capture-layout.md` loads on every `analyst` run. Nothing is rewritten and there is nothing to migrate. `docs/upgrading-to-v10-4.md` is the note.

**Upgrading from v10.2?** v10.3 takes the `**Status:**` head field off the decision-record template as well, and adds one question at a Circle closure: the orchestrator reads the plan's `## Where this work stops` clauses back to you and asks whether each holds. Nothing is rewritten for you and there is nothing to migrate. `docs/upgrading-to-v10-3.md` is the note, and the v10.4 note above applies as well.

**Upgrading from v10.0 or v10.1?** v10.2 changes what a Circle record holds: the `**Status:**` head field leaves the template, and `## Directive` stops carrying prose once the Circle has a spec. Nothing is rewritten for you and no workbench file breaks. `docs/upgrading-to-v10-2.md` names the one case that needs a decision, and the v10.3 and v10.4 notes above apply as well.

**Upgrading from v9?** v10 removes a file every consuming project has at its root: `fusion-guard.json` is no longer read, and `fusion.json` replaces it. A Turn budget left in the old file is not applied — that setting has since been retired outright, so there is nothing to move across. `docs/upgrading-to-v10.md` is the two-check migration.

**Upgrading from v8 or earlier?** v9 is a removal release: eight mechanisms, two agents and five skills left the plugin. Nothing breaks and no migration step is required, but a project set up under an older version may still hold configuration and workbench files that nothing reads any more. `docs/upgrading-to-v9.md` is the cleanup checklist, and `docs/upgrading-to-v10.md` above applies as well.

### Alternative — Claude Code marketplace (not recommended)

```bash
/plugin marketplace add tenzoki/claude-plugins
/plugin install fusion@tenzoki-plugins
```

The marketplace path has no `fusion` launcher; start an agent directly with `claude --agent fusion:orchestrator` (the plugin must be enabled in the project).

**Use one path, not both.** A marketplace install is separate from `~/.fusion`: `fusion --update` never refreshes it, `fusion --uninstall` never removes it, and a plain `claude` session in a project where it is enabled loads that copy. `claude plugin list` shows every marketplace install with its scope and project. Remove one with `claude plugin uninstall fusion@tenzoki-plugins --scope <user|project|local>`, run from inside the project for `project` and `local`. To update one, pull the marketplace clone (`git -C ~/.claude/plugins/marketplaces/tenzoki-plugins pull origin main`), run `claude plugin update fusion@tenzoki-plugins` (with the same `--scope` it was installed at) and restart Claude Code.

### The `fusion` launcher

The HTTPS installer writes `fusion` to `~/.local/bin`. It runs Claude Code with the plugin loaded and a chosen agent:

```bash
fusion                   # --agent fusion:orchestrator (default)
fusion code-implementer  # --agent fusion:code-implementer (bare names auto-prefixed)
fusion --yolo            # add --dangerously-skip-permissions (skip approval prompts)
fusion code-implementer -p "..." # extra args after the agent pass straight to claude
fusion --help            # full usage
```

Inside a project set up with `/fusion:setup`, the launcher points Claude Code's temp root and `TMPDIR` at `~/.fusion-tmp/<checkout-id>`, which a reboot and `git clean -xdf` leave alone, and agents write their intermediate files there. Setup grants that directory so writes to it need no approval, and links `<root>/tmp` to it for you to look through; the link is for viewing only. Nothing deletes the directory: clear it yourself when you want the space back. On the marketplace path, which has no launcher, export both variables before `claude`, with the path the `tmp=` line of `/fusion:check --only tmp` prints. Without them, and without a sandbox, the entries setup writes deny Claude's `Write` and `Edit` into its own scratchpad under `/private/tmp`, and in default and acceptEdits modes also Bash's `rm`, `>`, `touch`, `mkdir` and `cp` there. A program that opens the file itself, such as python's `open()`, is never stopped. Under bypassPermissions or `fusion --yolo` only `Write` and `Edit` were shown blocked: a Bash redirect was seen getting past the deny, and the other commands were not measured there. The header of `bin/fusion-tmp` has the measurement:

```bash
export CLAUDE_CODE_TMPDIR="$HOME/.fusion-tmp/<checkout-id>" TMPDIR="$HOME/.fusion-tmp/<checkout-id>/"
```

Why a settings file cannot do this is in `README-agents.md` `## Releasing`, the installer invariants.

### Requirements

- **Claude Code v2.1.63+** (the oldest version fusion is known to load on; it is tested on current releases).
- **Node.js 20.12.0+** for the hooks and the record codec. Both ship pre-compiled (`hooks/dist/`, `codec/dist/`), so no `npm install` is needed at runtime, only `node`. Without it no session can file or update a record.
- **Python 3** for the monitor dashboard.

## Setup

Run once per project, at its root. A session does not need it to start working; run it again only after an update of fusion or when the workspace is damaged:

```bash
/fusion:setup
```

This creates `fusion-workbench/` (the shared workspace, including `.guard-state/`), copies in the monitor binary and the stylometric voice profiles, seeds `fusion.json` at the **project root** (your project's own fusion settings, git-tracked, so commit it), and writes a `.fusion-setup` marker. Every agent and hook locates the workbench by walking **up** from its working directory until it finds that marker — so agents run correctly from any subdirectory of the project.

Setup is the only thing that creates a workbench. Without it, a session works normally but records nothing, the roles halt with "no fusion workbench found", and the hooks do nothing. That is intentional, so a session whose working directory happens to land elsewhere never spawns a stray workbench.

## Your first session

**The daily loop, in five lines:** morning — `/fusion:cadence` shows what you have actually been doing; work — start a session and say what you want; ideas on the way — `/fusion:wp` files them without breaking stride; done — `/fusion:cleanup` commits what is left and pushes. Everything below is that loop in detail.

Start a session and give it a task:

```bash
fusion                                   # marketplace install: claude --agent fusion:orchestrator
```

Then say in the chat what you want, for example *"fix the failing test in the parser"*. The session reads the code, makes the change, runs the tests, commits each finished piece and reports once at the end. It goes on without asking until the request is met. A decision you made on the way is recorded, and a defect it found but did not fix is filed as an issue.

Other roles run on a trigger: name one (*"have the reviewer read this change"*), ask for work that spans several packages, which gets a written plan first, or prepare a release or a change to sensitive code, which gets a review. A reconciliation (`/fusion:reconcile`) checks the records against the project when you ask for it.

You are asked before ontology changes to the structure, before deleting data or files your request did not imply, and wherever the goal is unclear.

Watch it live. In a second terminal at the project root:

```bash
./fusion-workbench/monitor "My Session" 8099
```

This serves a live HTML dashboard at `http://localhost:8099` (reading `orchestrator-events.jsonl`, which the hooks write). Arguments: `name` and `port` are required; `-n <N>` sets max event lines (default 100), `-i <sec>` the refresh interval (default 2).

## Best practices

- **One goal per session.** Give a session a single, clear outcome. Three unrelated goals are three sessions, or file the extras as work packages (below) and take them one at a time.
- **Read the questions.** The session asks before structural ontology changes and destructive operations. `--yolo` skips Claude Code's own prompts; use it for a throwaway loop, not for real work on a shared tree.
- **Trust tracking files only after reconciliation.** Status markers in plans and issues can lag reality mid-session. Ask for a reconciliation before you rely on what the tracking files claim — nothing schedules one, so it runs when you say so.
- **Keep the working tree clean.** The session commits each finished piece by file name and leaves changes it did not make alone. Start from a clean tree, so it stays clear which change came from where. The event log may stay modified after the last commit; its rows go into the next one.
- **One task, or a backlog.** For one task, just say it. When you have several units of future work, file each as a work package with `/fusion:wp` and claim one. Nothing ranks them.
- **Keep `CLAUDE.md` and `./rules/` current.** Every session loads your project rules. Stale rules mean stale behavior — treat them as living config, not documentation.
- **Say yes to Setup's permission question rather than reaching for `--yolo`.** `/fusion:setup` offers once to write a permissive `.claude/settings.local.json` for the project. It persists across sessions, it is a considered choice you made once, and it keeps the catastrophic-operation backstop that `--yolo` removes. `--yolo` is per-run, unconditional, and worth keeping for throwaway loops. Decline the question and the project simply keeps its per-tool approval prompts; Setup will offer again next run.
- **Nothing blocks your writes.** fusion's hook layer is observation-only: it allows every tool call, traces the write-tool ones into the event log the monitor renders, and tells you when your `fusion.json` is broken. It used to enforce — a protected-path deny, a decision-governed deny, and a halt after three blocks — and each was removed on its own measurement. See [Configuration](#configuration) for what the file still sets, and [`README-hooks.md`](README-hooks.md) for what each check was and why it went.

## Configuration

- **Your project's settings** — one file, `fusion.json` at your project root, which `/fusion:setup` seeds from [`templates/fusion.json`](templates/fusion.json). It declares nothing and documents each key you can set in its own notes. **What it configures today is `citations.extraPaths`, the non-Markdown paths your project declares as carrying record citations, and nothing else.** The merge is two layers, per leaf key — your file, then the built-in defaults in `hooks/lib/config.ts` — so a key you declare wins outright and a key you leave out falls straight through. It is git-tracked on purpose: which of your files fusion's citation helpers read should show in a diff. Runtime state lives per-project in `fusion-workbench/.guard-state/` (gitignored). See [`README-hooks.md`](README-hooks.md) for what the hooks do with it.

### Settings

| Goal | Change |
|---|---|
| Bound how much a session does in one go | Nothing to set: the session works until your request is met. `orchestrator.maxTurns` and `orchestrator.dispatchMinutes` are retired; delete them if your file still has them, or an advisory repeats |
| Have the citation helpers read your non-Markdown files too | `citations.extraPaths`, declared as `{"citations": {"extraPaths": ["src/**/*.go"]}}`. Each entry is a git pathspec under `:(glob)`, resolved against the files git tracks. `bin/fusion-citation-check` and `bin/fusion-citation-sweep` add exactly those files to the Markdown corpus they already read; no hook reads it. Outside Markdown there is no code fence and no block quote, so fusion cannot tell a token that points at a record from one that shows what a record name looks like — you declare the files that cite, and leave out the ones that exhibit. Declare nothing and you get today's behaviour exactly. A value that is not an array of non-empty strings is dropped whole, named in an advisory, and inherits as if absent |
| Stop the advisory naming `fusion-guard.json` | Delete `fusion-guard.json`. Copy nothing across: everything that file could set is retired too. That file is **retired**: fusion replaced it and no longer reads a byte of it. The advisory repeats on every guarded tool call until the file is gone. Full account in [`README-hooks.md`](README-hooks.md#per-project-configuration-fusionjson) |
| Loosen the guard | There is nothing to turn down. The hooks block nothing and decide nothing — see [`README-hooks.md`](README-hooks.md) for what each removed check was and the measurement that removed it |

- **Rules** — three layers, all discovered by `bin/fusion-rules`: the module's own `rules/` (loaded by the roles), the project's `./rules/` (fusion-agent-specific rules — capture layouts, priority overrides), and the project's `.claude/rules/` (project-wide rules every Claude session should respect — coding and ontology standards). Missing files are skipped silently; add what your project needs.
- **Language and voice** — set `**Language:** en` (or `de`) in your project `CLAUDE.md`. Setup copies four stylometric profiles into `fusion-workbench/stilwerk/`: `default-voice-{en,de}.yaml` (long-form writing, for prose agents) and `chat-voice-{en,de}.yaml` (short-form chat, for every agent). The `**Language:**` line selects the chat pair. A project whose written files use a different language than its chat adds an optional second line, `**Artifact language:** en` (or `de`), which then selects the writing pair — leave it out and one language governs everything, as before. Both lines are defined in `rules/fusion-workbench-conventions.md` `## Project language`.

## fusion-workbench

`fusion-workbench/` at the project root is the shared workspace for all agents. **One kind, two candidate stores**: a work package's own container under `work-packages/`, and `shared/` for work belonging to no package. Session and hook state stays at the root.

```
fusion-workbench/
├── work-packages/                # one directory per work package
│   └── <stamp>-<slug>/           # the package's pair, plus what it produced
│       ├── <stamp>-<slug>.md     # its narrative
│       ├── package.json          # its control file, written by the codec
│       └── plans/ issues/ decisions/ reviews/ analyses/ history/
├── shared/                       # the same kinds, for work belonging to no package
│   ├── plans/ issues/ decisions/ reviews/ analyses/
│   ├── history/ investigations/ consultations/ memos/ forum/ checkouts/
├── archive/  stilwerk/  monitor
└── (root-anchored: workbench.json, .json-state/, orchestrator-events.jsonl,
     .guard-state/, .commit-lock/, .session-marker, .checkout-id,
     .cadence-anchors, .check-stamps)
```

**The Origin Rule makes the placement decision**: an artefact belongs to the work package whose brief caused it to come into existence, and to `shared/` when no package is in scope. Cross-cutting relevance is cited rather than copied. Agents never hard-code these paths — `bin/fusion-paths` resolves them at the start and names the container of the work package this checkout has claimed, or the shared store when it holds none. What v11 removed here was the six-state Circle record and the ranking layer over it, not the container; the container store took the name `work-packages/` at v12, and `/fusion:migrate` renames a v11 workbench's stores to the v12 names.

**State lives in JSON, the text in Markdown.** Since 13.0.0 every work package, issue, plan, discussion and decision is a pair: its Markdown narrative and a control file beside it (`package.json`, `<name>.record.json`) that only the codec writes, through `bin/fusion-write`. Nothing renames a file to change its state, and nothing edits a control file by hand. The states:

- **issues / plans:** `open` · `in_progress` · `closed` · `deferred`
- **decisions:** `open` · `answered` · `implemented` · `deferred` · `superseded`
- **work packages:** `open` · `claimed` · `paused` · `done` · `dropped`

`claimed` is the value the record kinds have no equivalent for, and it is what the package store exists to carry: it names the checkout doing the work. A name written before `/fusion:migrate` keeps its `_o_`-style marker; the letter is history and is never read for state.

Rule of thumb: file in `issues/` when the resolution is "go fix it," in `decisions/` when it's "decide and record," and as a work package under `work-packages/` when it is a job somebody is going to do. The full layout, the work-package grammar and the operations that move each record's state live in [`rules/fusion-workbench-conventions.md`](rules/fusion-workbench-conventions.md).

Two surfaces open the workbench for you directly: `/fusion:memo` appends your personal notes and tasks to `shared/memos/`, `/fusion:wp` files each idea as its own work-package directory under `work-packages/`, and `/fusion:cadence` scans commits and the whole workbench tree into a per-day activity log at the project root and then digests that log into what you have actually been working on — topics since yesterday, topics of the last seven days, and the themes that keep recurring ranked by how many distinct days they show up in. The digest lands next to the memos as `cadence-<checkout>.md` and is overwritten on each run; the log underneath it is rewritten in the same pass, so there is nothing to refresh beforehand.
