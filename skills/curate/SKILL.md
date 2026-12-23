---
description: Reconciles the project's three normative surfaces — its decision records, its own rule files, and CLAUDE.md — against its recorded history: dispatches the policy-curator to survey, puts the change ledger to the user for approval, then dispatches it again to apply only what was approved.
allowed-tools: [Bash, Read, AskUserQuestion, Agent(fusion:policy-curator)]
---

# Fusion — curate (reconcile the normative surfaces)

The user invoked `/fusion:curate`. This is the user-facing surface for the `policy-curator` agent. It dispatches the agent to **survey**, reads the run file the agent wrote, holds the **approval** itself, and dispatches the agent a second time to **apply** only the entries the user approved.

**It performs this procedure and no other.** No pass runs before it or after it, and nothing here commits: the policy-curator's edits are working-tree edits, and `/fusion:cleanup` is what commits them when the user runs it.

Takes three optional arguments, `--full` (the unbounded evidence pass), `--edges` (the work-package edge subject) and `--placement` (the placement run, which may propose moving a passage out of a surface), passed through to the survey dispatch in Step 2; `--placement` also reaches the apply dispatch in Step 6.

**This workflow writes nothing.** The two dispatches are the only writes in the whole operation, and only the second one reaches a normative surface. Rejecting everything at the approval leaves all three surfaces byte-identical and still leaves the run file on disk.

**The approval lives here because `AskUserQuestion` does.** The grant in this file's frontmatter belongs to the skill body running in the main session; it does not travel to a dispatched child run. So the agent surveys, returns the approval question, and this workflow puts it to the user. `agents/policy-curator.md` `## Tool Discipline` defines all three invocation shapes. Do not restate that section here, and do not re-decide any part of it.

**The workflow re-derives nothing.** It does not read the three surfaces, does not judge a proposal, does not edit the ledger, and does not compose an entry the agent did not write. Its whole job is to carry a file path, three counts and an approval set between two dispatches.

## Step 1 — Pre-flight: resolve paths

```bash
"$FUSION_PLUGIN_ROOT/bin/fusion-paths" curate
```

Hold the emitted values (`WORKBENCH`, `OUT_ANALYSIS`). `$WORKBENCH` is absolute; every other value is workbench-relative. Never guess a path when the resolver fails — read the exit code, it says whose fault it is (full table in `rules/fusion-workbench-conventions.md` `## Path Resolution` → Exit codes):

- **Exit 1** — no workbench above `pwd`. Halt: `/fusion:setup` must run once at the project root. Do NOT bootstrap a workbench from here — setup is the single point of workbench creation.

Nothing in this workflow branches on where a store is: the policy-curator resolves its own write targets at its own Setup, and the run file lands where that resolution puts it.

## Step 2 — Dispatch the policy-curator to survey

Use the `Agent` tool with target `fusion:policy-curator`. The dispatch prompt's first non-empty content line MUST be the mode parameter.

Prompt body:

```
**Mode:** survey
```

Add `**Scope:** full` on its own line when the user passed `--full` — the unbounded evidence pass (decision `260827-0745_*_may-the-curators-evidence-pass-be-bounded-by-its-own-previous-run.md`). Add `**Edges:** on` when the user passed `--edges`, and `**Placement:** on` when the user passed `--placement` (`agents/policy-curator.md` `## Dispatch parameters`). The apply dispatch takes no `**Scope:**` or `**Edges:**` line. `survey` is the agent's default; passing it anyway is deliberate — the dispatch says which pass it wants. The agent resolves its own paths at its Setup, reads its evidence sources bounded by its anchor, and writes the run file. It writes to no normative surface in this pass. Wait for it.

## Step 3 — Read what the survey returned

The agent's report carries three things this workflow needs, and they are the approval question it could not put itself:

1. **The run file's path**, workbench-relative.
2. **The count per consequence group** (`agents/policy-curator.md` `### The approval`) plus the number of candidates, which are never offered for approval.
3. **The blast-radius check** — whether proposed deletions exceed 20 percent of any single surface's bytes; with it, each surface's net byte delta.

Then read the run file itself with the `Read` tool, at `$WORKBENCH/<run-file path>`. It carries the entry ids, which per-entry approval needs, and the outcomes section this workflow reports from in Step 7.

**Two conditions halt here, and neither is repaired from this workflow.** Report what was found, name the run file path as the agent gave it, and dispatch nothing further:

- The reported path does not start with the `$OUT_ANALYSIS` value from Step 1. A ledger this workflow would relay into an apply dispatch has to be a run file where the agent writes one (`agents/policy-curator.md` `## The run file`); a path pointing anywhere else is not one, and guessing which file was meant would hand the apply pass a document nobody wrote.
- The file is not there, or cannot be read.

**A survey that proposes nothing is a complete result.** When every group count is zero, say so in one line, name the run file, and stop — no approval, no second dispatch. That is the ordinary outcome on a project whose surfaces are current.

## Step 4 — The scale confirmation, only when the blast-radius stop fired

This is a **separate prompt, asked before the ledger counts are shown**. Its whole content is the scale: which surface, how many bytes of it the run proposes to delete, and the 20 percent threshold it crossed. One `AskUserQuestion` with two options — go on to the ledger, or stop here without seeing it.

A run that wants to delete a fifth of a project's binding rules is either right about something large or wrong about something large, and both deserve a pause before the counts start reading like a summary. If the user stops, report the run file path so the proposal survives, and dispatch nothing.

When the check finds that no surface crossed the threshold, skip this step entirely and ask nothing.

## Step 5 — The approval

One `AskUserQuestion`. Keep it inside the eight-line cap in `rules/user-facing-output.md`, including the option list.

**The prompt never contains the ledger.** It names the run file's path, the count per consequence group in the most-consequential-first order `agents/policy-curator.md` `### The approval` sets, the count of candidates as text that says they are not on offer, and the blast-radius check with each surface's net byte delta in one clause. Constraint removals appear first in what the user sees, never last.

Three options:

1. **Apply everything.** Every entry in the ledger.
2. **Choose which groups.** A follow-up `AskUserQuestion` with `multiSelect`, one option per non-empty group, in the same order. What comes back marked is the approved set; everything unmarked is declined, and neither needs a third question.
3. **Apply nothing.** The default-safe answer, and an ordinary one — record it in a line and stop.

Below the options, one line invites per-entry approval by id: the user may instead reply with the ids the ledger carries, comma-separated (`L01,L04`), to approve exactly those. Ids run `L01` upward and the survey pass wrote them into the file, which is what lets per-entry granularity survive a prompt that never shows a single entry.

**Two questions at most, the second strictly narrowing the first.** Do not re-put an entry the user declined, do not ask them to confirm a set they have just marked, and do not open a question about anything other than what is in the ledger.

## Step 6 — Dispatch the policy-curator to apply

Only when at least one entry was approved. On a rejection, or on an empty follow-up selection, **dispatch nothing at all** — an empty approval set is a rejection, not an omission to be interpreted.

Use the `Agent` tool with target `fusion:policy-curator`. The first three non-empty content lines MUST be the three parameters, in this order:

```
**Mode:** apply
**Ledger:** <the run file path, workbench-relative, exactly as the survey run reported it>
**Approved:** <all, or the approved entry ids comma-separated>
```

When the user passed `--placement`, add `**Placement:** on` after the three lines, so the apply pass reads the ledger's relocation entries as asked for; without it, add nothing.

`**Approved:**` carries either the word `all` or an explicit id list, and nothing else. Do not paraphrase an approval into a sentence, do not write "everything except", and do not translate a group selection into prose — resolve the chosen groups to the ids those groups hold and pass the ids. `agents/policy-curator.md` `## Dispatch parameters` defines the refusals on the agent's side: a ledger path that does not resolve is a halt, and an id the ledger does not carry is a halt naming that id.

The apply pass re-reads from disk before touching anything, so an entry whose file moved while the approval was open is stale rather than applied — the whole before-text for most entries, and for the two edge fields the record and three preconditions, the rest of that shared line being other entries'. It is the agent's check, not this workflow's — do not attempt a verification of your own here.

## Step 7 — Report what happened

Read the run file again with the `Read` tool. The apply pass appended one outcome line per entry, in the vocabulary `agents/policy-curator.md` `## The run file` authors.

Report, in this order:

1. **What changed** — the count applied, per surface.
2. **What did not, and why** — every `stale` and every `failed` entry by id and file, with the reason as the agent wrote it. A write that did not land is a **failed** entry carrying whatever reason it had, never an applied one. Do not summarise these away: a partial apply reported as a completion is the failure this whole shape exists to avoid.
3. **How to undo it** — the revert paths, which each entry carries. For a git-tracked surface that is `git checkout -- <path>`; an entry whose file is not under version control says in those words that no revert path exists.
4. **The run file's path**, in the trailing details block, as the durable record of the run.

If an approved entry has no outcome line at all, say which one plainly. That, and not a silent run file, is how a broken relay announces itself.

## Boundaries

- The workflow performs **no write**. Not to a normative surface, not to the run file, not to the workbench. Both writes in the operation are the agent's.
- The workflow **judges nothing**. It does not open a rule file, a decision record or `CLAUDE.md` to check a proposal, and it forms no view about whether an entry is right. The evidence the user judges is in the ledger, and the agent put it there.
- The workflow **dispatches only `fusion:policy-curator`**, twice at most.
- The workflow **commits nothing**, and neither does the agent. The working-tree edits are left for the user or the orchestrator to commit.
- Safe to invoke during a running orchestrator session in the sense that it starts nothing: it claims no work package and touches no session state. The apply pass does edit files an active session may also be editing, so it is worth running at a quiet point.
- **The approval is never absent.** This body holds it. An orchestrator that dispatches the policy-curator mid-session proxies the same question instead (`rules/orchestrator-roles.md` `## Binding text`); a caller that cannot ask the user runs the survey pass and stops.

## Tone

Every user-facing sentence below is rendered in the project's chat language (`rules/fusion-workbench-conventions.md` `## Project language`).

For this workflow specifically:

- **The approval question leads with the decision**, not with a description of what the policy-curator does. The user invoked this and knows.
- **Groups are named in words**, not by tier number alone: "changes that remove a rule" reads, "tier 3" does not, and the tier can follow in parentheses.
- **Never print entry ids without the count they belong to.** `L01,L04` on its own is unreadable; "two entries, `L01` and `L04`" is not.
- **A run that proposes nothing gets one line.** No summary of the evidence sources, no restatement of what was checked — the agent's run file holds all of it for a reader who wants it.
