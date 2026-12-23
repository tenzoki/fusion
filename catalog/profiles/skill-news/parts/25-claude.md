## Step 6: offer the pull, once

Fetching changed no file. Pulling does, and it is the user's decision.

```bash
GD="$(git rev-parse --git-dir 2>/dev/null)"
LOG="$(git ls-files --full-name -- "$WORKBENCH/orchestrator-events.jsonl" 2>/dev/null)"
DIRTY="$(git status --porcelain 2>/dev/null | grep -vxF " M $LOG" | head -n 1)"
INPROG=no
[ -n "$GD" ] && { [ -e "$GD/MERGE_HEAD" ] || [ -d "$GD/rebase-merge" ] || [ -d "$GD/rebase-apply" ]; } && INPROG=yes
echo "dirty=${DIRTY:+yes} inprogress=$INPROG"
```

If `dirty=yes` or `inprogress=yes`, **do not ask**. Say what stands in the way (uncommitted changes, or a merge or rebase already running) and leave the pull to the user. A modified event log alone does not count: fusion wrote it, and the pull below settles it.

Otherwise ask once with `AskUserQuestion`: pull now, or leave it. On yes:

```bash
E="$WORKBENCH/orchestrator-events.jsonl"
git diff --quiet HEAD -- "$E" 2>/dev/null || "$FUSION_PLUGIN_ROOT/bin/fusion-commit-lock" with news -- bash -c 'git add -- "$1" && git commit -q -m "chore(events): settle the event log" -- "$1"' _ "$E"
git pull --rebase=merges || git rebase --abort
```

If the rebase stopped, the abort puts everything back: give the user git's message and leave the conflict to them. Force nothing.
