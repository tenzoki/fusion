2. **Stage and commit as one pair, under the project's commit lock.** The lock serialises access to the shared git index against any parallel session's agents; the `with` form acquires it, runs the command, and releases on any exit. Protocol, stale-lock paths and failure modes: `rules/commit-lock.md` `## Commit lock`.

   ```bash
   "$FUSION_PLUGIN_ROOT/bin/fusion-commit-lock" with cleanup -- bash -c 'git add -- "$@" && git commit -F "$0"' '<msg-file>' '<path>' '<path>'
   ```

   The message reaches `git` only via `-F`, so an apostrophe in it cannot end a quoted string. The message file and each path are single-quoted arguments of their own: on a path holding a `'`, stop and ask the user.

**Then commit the event log alone.** Each split appended a `commit` row to `fusion-workbench/orchestrator-events.jsonl`, so the log is dirty again. Stage that one absolute path, message file as above, and commit it in its own `with cleanup --` acquisition: a held region whose only path is the log emits no row (`rules/commit-lock.md` `### The lock writes the commit event`) and settles the log. Skip it when no split committed.
