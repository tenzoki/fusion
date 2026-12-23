# Agent Setup Contract

**Provenance:** 260718-1924-v5x-overhaul

What your Setup step means. Your prompt runs three commands in order:
`fusion-workbench-root` (finds the workbench; halt if it exits non-zero),
`fusion-rules <self>`, `fusion-paths <self>`.

## Read every emitted path

`fusion-rules <self>` prints one file path (or `skill:<name>`) per line. Read every path it
emits; a `skill:<name>` line names a skill to invoke when you need it.

It emits this file, `workbench-essentials.md` (how to read, file and cite records; the
`state-auditor` and the `policy-curator` get the full `fusion-workbench-conventions.md`
instead), `critical-stance.md`, the rules matched to your role, and the project's own rules
from `./rules/` and `.claude/rules/`.

## What `fusion-paths` emits

One `KEY=value` line per key. `OUT_*` is where you write, `SCAN_*` where you read and search.
Every value except `WORKBENCH` is **relative to `$WORKBENCH`**: join it to that, never to your
working directory. A `SCAN_*` value may name several directories, separated by spaces; search
all of them. Hold the values for the whole session and never guess a path.

On a non-zero exit, stop and report the helper's message. **Exit 4** is a bug in fusion, not a
fault in the user's workbench. **Exit 3** means the current work package could not be
determined: on a `legacy` workbench the user runs `/fusion:migrate`; on an `unsupported` one
the installed fusion is older than the workbench. (An exit 3 from `fusion-rules` means a
malformed manifest.)

## Voice profiles

If `fusion-rules` emitted a `chat-voice-*.yaml`, apply its anti-patterns and its
terse-and-direct whitelist to every line a human may read, your report included. A
`default-voice-*.yaml` is your profile for long-form writing. The two may name different
languages; that is intended. If a profile is missing, say so in your report and go on.

If you did not receive `user-facing-output.md`, your report goes to the agent that dispatched
you: lead with the outcome, keep the `Verification:` line where your prompt mandates one, and
skip decorative structure. The files you write follow the project's artefact language
(`rules/workbench-essentials.md` `## Language, files, secrets`).
