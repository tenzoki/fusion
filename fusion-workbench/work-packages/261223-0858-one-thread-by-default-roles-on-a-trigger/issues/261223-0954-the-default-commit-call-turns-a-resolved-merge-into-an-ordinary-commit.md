The default commit call turns a resolved merge into an ordinary commit
---
High. The one commit recipe of the core starts with `git reset -q`. During a merge that deletes `MERGE_HEAD`, so the commit loses its second parent and the other branch's clean changes stay uncommitted. Exit code 0, no message.
---
**Filed by:** reviewer, Kai Stalmann <ks@qantr.com>

`agents/orchestrator.md` `## Commit`: `git reset -q && git add -- "$@" && git commit -q -F -`. No sentence there or in `rules/commit-lock.md` covers a merge, cherry-pick or rebase in progress. The reset is older than 14.0.0, but until then the session committed only what an executor returned; now it does the user's "merge branch x and resolve the conflicts" itself, and this is the only commit instruction it has.

Reproduced in a scratch repository. Branch `x` changes `a` and `other`, `main` changes `a`; `git merge x` conflicts in `a`; `a` is resolved and committed with the literal call, naming `a`:

- exit 0; `git log -1 --format=%p` prints one parent;
- `git show HEAD:other` still has main's content, and `other` stands as modified;
- `git branch --no-merged` still lists `x`.

Direction: in a merge, cherry-pick or rebase, stage the resolved paths and commit without the reset; or have the held command refuse while `MERGE_HEAD`, `CHERRY_PICK_HEAD` or a rebase directory exists.

**Shown fixed by:** a test that extracts the call from the core, follows the core's text for a conflicted merge, and finds two parents and the other branch's file at HEAD.

---
Resolved: the commit call skips the reset while a merge, cherry-pick, revert or squash is being concluded; orchestrator-core.test.ts covers merge, cherry-pick and squash
