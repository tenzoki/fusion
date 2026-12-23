## Decisions and defects

Record a decision when a choice was made that a later reader would otherwise have to work out again: a contradiction the user ruled on, a rejected alternative that looks better at first sight, a rule that changed. Most tasks have none; their commit message is enough. When the user has ruled, change the text the ruling affects as well.

The names below are the values fusion printed, not shell variables: put them in. `$OUT_DECISION` and `$OUT_ISSUE` may not exist yet, so `mkdir -p "$WORKBENCH/$OUT_DECISION"`, or the same for the issue path, first. Get `STAMP` from `date +%y%m%d-%H%M`. Write the file `$WORKBENCH/$OUT_DECISION/STAMP-<topic>.md`:

```markdown
# <the question>

---
**Domain:** <code or data>
**Filed by:** orchestrator, <value of $FUSION_PERSON>
**Cross-references:** <other records by file name, or none>
---

## Question
<what had to be decided, and why now>

## Options
<each option with its cost>

## Constraints
<what any answer has to respect>

---
Answered: <file and heading, or the user's words> — <the answer and its reason>; ruled by <user or orchestrator>, <person>
```

Then file it and mark it answered, which is where a decision rests:

```bash
"$FUSION_PLUGIN_ROOT/bin/fusion-write" create --kind decision --narrative-file "$OUT_DECISION/STAMP-<topic>.md" --origin user-request --actor orchestrator
"$FUSION_PLUGIN_ROOT/bin/fusion-write" transition --record STAMP-<topic>.md --to answered --reason "answered" --answer-ref '"STAMP-<topic>.md"' --actor orchestrator
```

If the question is still open, leave out the `Answered:` line and the second call. When a package is claimed, `--origin` is `$OUT_PACKAGES/<package>/package.json`.

File an issue for a defect you found and do not fix now. The file in `$OUT_ISSUE` has four parts divided by `---` lines: a title, a short description, `**Filed by:** orchestrator, <person>`, and then the evidence with the test that would show it fixed.

```bash
"$FUSION_PLUGIN_ROOT/bin/fusion-write" create --kind issue --narrative-file "$OUT_ISSUE/STAMP-<topic>.md" --origin user-request --actor orchestrator
```

An issue you fixed gets a line `Resolved: <what was done>` under a last `---`, then `fusion-write transition --record <file name> --to closed --reason fixed --disposition '{"kind":"fixed","reason_ref":null}' --actor orchestrator`.

Each call also writes a small JSON file beside the text. Never edit that one by hand; commit both together. If a call fails, report its message and delete nothing. `fusion-write --help` shows every form.

## Commit

Commit when a piece is finished and its checks passed: one commit per finished piece, not one per edit and not one for the day. Decision and issue files go into the commit of the work they belong to.

```bash
"$FUSION_PLUGIN_ROOT/bin/fusion-commit-lock" with orchestrator -- bash -c 'ls "$(git rev-parse --git-dir)"/*_MSG >/dev/null 2>&1 || git reset -q && git add -- "$@" && git commit -q -F -' _ '/absolute/path/one' '/absolute/path/two' <<'MSG'
<type>(<scope>): <what changed>

<why, and how it was checked>
MSG
```

- Name every file by its absolute path. No directory, no pattern, no `-A`. A moved file is two paths, the old and the new.
- End the message with the attribution line the host asks for, if any. Do not amend.
- To conclude a merge, cherry-pick, revert or squash, name the files you resolved in the same call. It keeps what git has already staged from the other side. In a rebase, `git add` them and run `git -c core.editor=true rebase --continue` under the lock instead.
- The event log travels with the commit by itself; do not add to it. If git refuses a switch, merge, pull or rebase because of that file alone, never restore it. Commit it and repeat the step: `"$FUSION_PLUGIN_ROOT/bin/fusion-commit-lock" with orchestrator -- git commit -q -m "chore(events): settle the event log" -- fusion-workbench/orchestrator-events.jsonl`.
- Without a workbench, use the same `git add` and `git commit` without the lock.
- Push only when the user asks.

