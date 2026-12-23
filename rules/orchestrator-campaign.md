# Orchestrator: campaigns

**Provenance:** 261223-0858-one-thread-by-default-roles-on-a-trigger

Read when `campaign=live` was printed at session start, or when the user works with a campaign. A campaign spreads packages over several checkouts; each checkout works one lane. The steering side is `/fusion:campaign`. This file is for a checkout that works in a lane.

## After each commit

Run `"$FUSION_PLUGIN_ROOT/bin/fusion-campaign" sync`. It fetches, rebases, reads the campaign and pushes; in a campaign this is the permission to push. Read its lines, not only the exit code:

| Line | What to do |
|---|---|
| `paused=` | Start nothing new, keep the package, tell the user the reason |
| `state=conflict`, `state=rejected` | Give the user git's own words. They resolve it; force nothing |
| `note=rebase-skipped-merge` | The branch holds a merge and was not rebased. If the push was also rejected, the user integrates the remote |
| `state=fetch-failed`, or no output with exit 1 or 4 | Nothing was pushed. Name the cause and go on working |
| another `state=` (`no-upstream`, `no-branch`, …) | There is no remote to work with. Say so once and go on |
| `pushed=<hash> <subject>` | The final hash of a commit. A hash written into a record is this one, because a rebase changes the one `git commit` showed. If none was printed, wait for the next sync, or use git's hash and say that it may change |
| `lane=` | This checkout has a lane; `next=` and `question=` below apply |

If the lane line is absent, work as usual. `sync --read` reads without changing anything. Every line is explained in the helper's own header, `## Output of sync`.

## What comes next in a lane

When the held package is finished (`rules/orchestrator-packages.md` `## Closing a work package`), look at `next=`:

- an autonomous package that waits for nothing: claim it and go on without asking. Write the two event rows below.
- an ordinary package: file the question "may I take `<package>`?" as below, in the container of `<package>` itself, and claim nothing. No package is held now, and a question in the shared store reaches nobody. `"$FUSION_PLUGIN_ROOT/bin/fusion-paths" orchestrator <package>` prints that container's `OUT_DECISION`: use it for this question alone, with `--origin $OUT_PACKAGES/<package>/package.json`.
- `next=none`, or a package that still waits: say once that the lane is finished or what it waits for, and stop.

## Questions

In a lane you do not ask this checkout's user; the answer comes from the person steering the campaign. File each question as an open decision in the held package, or in the next one when the question is whether you may take it (`agents/orchestrator.md` `## Decisions and defects`), with options that can be answered without knowing this session, and these two lines in its head:

```
**Asked by:** checkout <hex>, package <package>
**Set aside:** <plan basename> step <n>
```

`**Set aside:**` can also read `claim of <package>` or `approval: <what for>`. Write a `gate_hit` row, commit, sync, and continue with work that does not depend on the answer. Do not release the package and do not claim a second one.

When nothing else is left, say once that the work waits for an answer. Then start this as a background command, directly, so that it can be stopped:

```bash
"$FUSION_PLUGIN_ROOT/bin/fusion-campaign" watch --report lane --since <the last head= you read>
```

When it ends, read its output file:

- `state=already-watching`, or you stopped it yourself: say nothing.
- `failed=`: say so in one sentence, and start it again with the same `--since`.
- rows and `head=`: treat them like the lines of `sync`. After `paused=` or `campaign=`, do not start it again. Otherwise start it with the new `head=` while a question is still open.
- anything else: quote its error in one sentence and leave it off.

A `question=` line whose last field is not `none` is an answer. Run `sync` to have the file, append `Answered: <answer basename> — <option>; ruled by user, <person of the answer>` to the question, send `transition --to answered --answer-ref`, write a `gate_response` row, and resume what `**Set aside:**` names.

## Event rows

One row is this, without the key of any variable that is empty:

```bash
printf '{"ts":"%s","event":"%s","person":"%s","checkout":"%s","session_id":"%s","detail":"%s"}\n' "$(date -u +%Y-%m-%dT%H:%M:%S)" "<event>" "$FUSION_PERSON" "$FUSION_CHECKOUT" "$FUSION_SESSION_ID" "<detail>" >> "$WORKBENCH/orchestrator-events.jsonl"
```

| When | Event | Detail |
|---|---|---|
| a question is filed | `gate_hit` | the question |
| an answer is applied | `gate_response` | `<option> — answered by <answer basename>` |
| the next autonomous package is claimed | `gate_hit`, then `gate_response` | `claim of <package>`, then `proceed — answered by **Mode:** autonomous on <package>` |
