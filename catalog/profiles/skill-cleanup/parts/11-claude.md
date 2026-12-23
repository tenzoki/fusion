2. **Stage and commit as one pair, under the project's commit lock.** The lock serialises access to the shared git index against any parallel session's agents; the `with` form acquires it, runs the command, and releases on any exit. Protocol, stale-lock paths and failure modes: `rules/commit-lock.md` `## Commit lock`.

   ```bash
   "$FUSION_PLUGIN_ROOT/bin/fusion-commit-lock" with cleanup -- bash -c 'git add -- "$@" && git commit -F "$0"' '<msg-file>' '<path>' '<path>'
   ```

   The message reaches `git` only via `-F`, so an apostrophe in it cannot end a quoted string. The message file and each path are single-quoted arguments of their own: on a path holding a `'`, stop and ask the user.

The event log travels with each split by itself. The row the last split leaves behind waits for the next commit.
