6. **Report** to user: summary + path to planning doc
7. **STOP.** Your job ends here. The user decides when and whether to execute. Do not launch agents, create tasks for agents, or suggest immediate execution. Return control to the user.

## Plan Output Format

```markdown
# Implementation Plan: <feature/task>

**Date:** YYYY-MM-DD
**Spec:** <path to requirements-designer spec, or "none — planned from raw request">
**Decidability:** <the load-bearing question this plan's mechanism answers, and whether it is decidable from the inputs that mechanism has; if not, name the change of mechanism>

## Directive

<What we're building and why — if a spec exists, reference it, don't restate it>

## Current State

<Relevant existing code, patterns, constraints>

## Approach

<High-level strategy>

## Implementation Steps

1. **<Step Title>**
   - Executor: one of the executors in the active set (default `code-implementer` | `data-implementer`; `analyst` if named)
   - Files: `path/to/file.ext`
   - CLAUDE.md: <why every session needs this content; only on a step whose Files names `CLAUDE.md`>
   - Changes: <what to add/modify>
   - Dependencies: <which earlier step(s) this depends on, or "none">

2. ...

(Every step MUST declare exactly one Executor from the active executor set. See "Executor Agents" above for the set and routing rules. **A step's number is its anchor**: never renumber a step and never add one after filing; progress moves only through `transition --steps` (`fusion-workbench-conventions.md` `### Planning files`), and a bracket mark in the narrative sets no state. **A step's stated endpoint is a state the artefact can occupy, or the step names the write that makes it one.** A narrow reading bounds scope well and can name a half-measure that does not exist; ask it here, where the plan is read, because no checker can. **A step's acceptance names only a suite state the step's own files can reach:** where a later step's regeneration (a golden, a fixture, a pin re-approval) or a file another step owns clears a red this step causes, the criterion names that one test file as the expected red and any other red as a stop, and never a green suite alone. A record the step writes (a `Resolved:` line, a history note) is inside the gates' corpus, so the run that verifies the step comes after every record write the step makes.)

