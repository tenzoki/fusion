
## Step 9: the watch

**Every use of this command while a campaign is running turns the watch on**, after whatever else it did: start `"$FUSION_PLUGIN_ROOT/bin/fusion-campaign" watch --report steering --since <last head= read>` as the Bash `run_in_background` command itself, so `TaskStop` ends it. Its notice does not show its output: read the task's output file and take the first case that holds. You stopped it, or `state=already-watching`: no text. `failed=`, `unread` included: one sentence, then restart it with the same `--since`. Rows and `head=` (the helper's header, `## probe and watch`): `new-question=`, offer to answer it (Step 8); `new-ready=`, Step 3's words. A `campaign=` row ends the watching; without one, restart it `--since` that `head=`. Anything else, any non-zero exit included: one sentence quoting its stderr; it stays off.

Stop it (`TaskStop`) after a `pause` or `end` in this session, and when the user says to stop watching.
