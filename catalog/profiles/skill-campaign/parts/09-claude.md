
## Step 9: the watch

**Every use of this command while a campaign runs in this checkout's working tree turns the watch on**, after whatever else it did, pushed or not: start `"$FUSION_PLUGIN_ROOT/bin/fusion-campaign" watch --report steering --since <last head= read>` as the Bash `run_in_background` command itself, so `TaskStop` ends it. Read its output file, not its notice; the first case that holds wins. You stopped it, or `state=already-watching`: no text. `failed=`, `unread` included: one sentence, then restart it with the same `--since`. Rows and `head=` (the helper's header, `## probe and watch`): `new-question=`, offer to answer it (Step 8); `new-ready=`, Step 3's words; then, while a campaign runs in the working tree, restart it `--since` that `head=`. Anything else, any non-zero exit included: one sentence quoting its stderr, or its notice's exit where there is none; it stays off.

Stop it (`TaskStop`) when a use leaves no campaign running in the working tree, or the user asks.
