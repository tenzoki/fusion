fusion-campaign sync rebases a merge commit flat before the push
---
`sync` step 6 runs `git rebase --quiet <upstream>` (`hooks/lib/campaign-sync.ts`, the section headed "6 the rebase"). A plain rebase drops every merge commit in `<upstream>..HEAD` and replays the merged commits as copies with new hashes, so the merge is lost, the merged branch is no longer an ancestor, and the `pushed=` lines name the copies.
---
**Filed by:** orchestrator, Kai Stalmann <ks@qantr.com>

Reported from a consuming project by checkout 089be00b on 2026-12-19: the merge commit `94d837e07` on `tree-shape`, which merged `origin/main` so `main` could fast-forward to the branch, was flattened by the per-commit `sync`; `origin/tree-shape` took the copies (the release commit `8dff419a4` became `5eb943176`) and `main` could no longer fast-forward. Repaired there by hand: reset to the merge, a push with lease, `tree-shape:main` pushed by hand (`620a16ab6`).

Reproduced here 261221 in a scratch repository: branch commit, merge of `main` into the branch, then `git rebase --quiet origin/<branch>` with the upstream **unmoved**. The history came back linear and `origin/main` was no longer an ancestor of HEAD. The same rebase with `--rebase-merges` kept the merge. So the loss does not need a concurrent push: every merge sent through the per-commit `sync` is flattened.

`hooks/lib/__tests__/campaign-sync.test.ts` has no case with a merge commit in the range.

Acceptance: a `sync` whose `<upstream>..HEAD` holds a merge commit leaves that merge in the pushed history (the merged parent stays an ancestor of the pushed head), says on its output page that the rebase was not run and why, and a test in `campaign-sync.test.ts` covers the case with the upstream unmoved and with it moved.
---
Resolved: `sync` step 6 now reads `git rev-list --merges <upstream>..HEAD` and, where it names a merge, skips the rebase exactly as it does for a deferral and still attempts the push as a fast-forward (a moved upstream is `state=rejected`, nothing forced); each such merge is printed as `note=rebase-skipped-merge<TAB><full hash>` (`hooks/lib/campaign-sync.ts` `sync`, documented in the `bin/fusion-campaign` header, steps 6 and the `sync` output section). Covered by the merge case in `hooks/lib/__tests__/campaign-sync.test.ts`, the upstream unmoved and moved.
