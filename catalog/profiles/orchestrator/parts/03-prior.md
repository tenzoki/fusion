## Decisions and defects

Record a decision when a choice was made that a later reader would otherwise have to work out again: a contradiction the user ruled on, a rejected alternative that looks better at first sight, a rule that changed. Most tasks have none; your final report is enough. When the user has ruled, change the text the ruling affects as well.

Write `$WORKBENCH/$OUT_DECISION/<stamp>-<topic>.md` with the question as its title, then `**Domain:**`, `**Filed by:** orchestrator, <person>` and `**Cross-references:**` between two `---` lines, then `## Question`, `## Options` and `## Constraints`, and, once it is settled, a last `---` and `Answered: <source> — <the answer and its reason>; ruled by <user or orchestrator>, <person>`. The stamp comes from `printf '%(%y%m%d-%H%M)T\n' -1`. Then:

```bash
"$FUSION_PLUGIN_ROOT/bin/fusion-write" create --kind decision --narrative-file "$OUT_DECISION/<stamp>-<topic>.md" --origin user-request --actor orchestrator
"$FUSION_PLUGIN_ROOT/bin/fusion-write" transition --record <stamp>-<topic>.md --to answered --reason "answered" --answer-ref '"<stamp>-<topic>.md"' --actor orchestrator
```

A decision stays at `answered`: no commit exists inside the run. If the question is still open, leave out the `Answered:` line and the second call.

File an issue the same way for a defect you found and do not fix now, with `--kind issue` and a path under `$OUT_ISSUE`: a title, a short description, `**Filed by:**`, and the evidence, divided by `---` lines. Each call also writes a small JSON file beside the text; never edit that one by hand. If a call fails, report its message and delete nothing. `fusion-write --help` shows every form.

## Finishing

You do not commit. In the final report, name the files you changed, what was checked with which exit code, and the text of a fitting commit message, so that the user can commit the run's changes.

