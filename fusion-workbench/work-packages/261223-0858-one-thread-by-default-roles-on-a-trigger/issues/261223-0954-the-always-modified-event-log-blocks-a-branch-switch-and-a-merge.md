The event log that always stands modified blocks a branch switch and a merge
---
Medium. After every commit the log stays modified. Git then refuses to switch to a branch, or to merge or pull a commit, whose log differs. No instruction tells the session what to do.
---
**Filed by:** reviewer, Kai Stalmann <ks@qantr.com>

Before 14.0.0 the log was committed alone after each commit, so the tree was clean. Now it is dirty after every commit by design. The exceptions named in `rules/commit-lock.md` are `fusion-campaign sync` and `/fusion:news`; `docs/upgrading-to-v14.md` tells the user about a pull by hand. The core says only "The event log travels with the commit by itself; do not add to it", and forbids stash, `checkout .` and `restore .`.

Reproduced in scratch, with a tracked log:

- one commit on `feat` under the lock, then `git checkout main`: refused, local changes to `orchestrator-events.jsonl` would be overwritten, exit 1;
- `git merge --ff-only` of a commit that carries log rows: the same refusal, exit 1.

So "commit this on a feature branch, then go back to main", "merge the branch" and "pull" all fail in an ordinary session. The likely way out for a model is to restore the one file, which discards rows. `git rebase --continue` under the lock also stops while the log is modified.

Direction: one sentence in `## Commit` with the log-only commit `/fusion:news` already uses, for when git refuses because of the log.

**Shown fixed by:** the core names that step, and a test runs commit on a branch, settle, switch to main.

---
Resolved: the core gives a log-only commit under the lock and forbids restoring the file; orchestrator-core.test.ts runs it
