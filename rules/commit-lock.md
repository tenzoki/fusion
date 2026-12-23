# The Commit Lock

**Provenance:** 260801-1244-guard-rules-write; narrowed to the commit lock and renamed in 260815-0007-remove-eight-mechanisms-and-cap-growth

Emitted to no agent: the core prompt carries the one call it needs, the agents that may
commit directly carry the instruction inline, and `/fusion:commit` and `/fusion:cleanup`
cite this file from their own bodies.

## Commit lock

A POSIX mutex around `git add` + `git commit` operations against the project's working tree. Defends against the cross-agent staging race where parallel agents' commit operations interleave at the git-index level (commit absorption, orphan commits, WT-left-dirty outcomes).

### When it activates

Always, when any party is about to commit. Workbench-anchored — different projects have independent locks; sessions on the same project share one lock.

### Mechanism

Atomic `mkdir fusion-workbench/.commit-lock/` (POSIX guarantees mkdir either creates the directory exclusively or fails). The lock is root-anchored, like the other project-wide state — it guards the project's git index, which no single work package owns. The holder file `.commit-lock/holder` records three lines: `tag`, `pid`, `acquired_at` (RFC-3339 UTC). The holder write is noclobber (`set -C`): if a holder file already exists at write time, this acquirer was suspended between its `mkdir` and the write, got reaped, and another party took the lock — the write fails and the acquisition counts as lost (the acquirer re-enters the poll loop) instead of overwriting the new holder.

Stale-lock detection at 60 seconds, on two paths. With a holder file: if the recorded PID is no longer running AND the lock is older than the threshold, the next acquirer force-releases it. Without a holder file (the holder died — or is still suspended — between `mkdir` and the holder write, or the directory was created some other way): the directory is aged on its own mtime and force-released past the same threshold — otherwise it would block acquire forever with nothing recorded to go stale.

### Helper

`bin/fusion-commit-lock` with subcommands:

- `acquire <tag>` — block until acquired (200ms poll, exponential backoff to 2s, indefinite wait)
- `release` — release the lock (must hold or recorded PID dead)
- `with <tag> -- <cmd...>` — canonical pattern: acquire, run, release on any exit
- `check` — diagnostic; print lock state, no mutation

The `with` form is canonical; explicit `acquire`/`release` exists for control-flow that has to run inside the held region, and no shipped call site holds the lock that way today.

**`with` performs a `cd`.** It resolves the workbench root (`bin/fusion-workbench-root`, walking up from the caller's working directory) and runs the wrapped command there: not the caller's directory, and not the git toplevel. Every pathspec in the held command is therefore written absolute; a toplevel-relative or caller-relative staging list exits 128 with nothing staged wherever the three directories differ.

### Who acquires

- **Orchestrator** at `agents/orchestrator.md` `## Commit`: staging and committing in the held command.
- **code-implementer / data-implementer** ONLY if they commit directly (rare; default is the orchestrator commits on their behalf).
- **`/fusion:commit` and `/fusion:cleanup`** — the two workflows that commit; each wraps every stage+commit pair in `with <skillname> --` (tags `commit`, `cleanup`). Neither is served by `bin/fusion-rules`; their bodies carry the instruction and cite this section directly.
- **Other agents** — never commit, never need the lock.

### Tag conventions

Mandatory. Used in stale-lock messages. Format: the agent name (`orchestrator`, `code-implementer`, `data-implementer`) or the committing workflow's name (`commit`, `cleanup`).

### Failure modes

- **Concurrent acquire from a different party** → polled every 200ms with exponential backoff to 2s. One stderr message after the first failed acquire (`waiting for commit lock held by <other-tag>...`; a holder-less directory is named as `held by ?` with the way out); silent thereafter. Blocks indefinitely — no max-wait timeout.
- **Crash mid-commit** → next acquirer's stale-lock detector force-releases after 60 seconds if the recorded PID is dead. Stderr warning announces the force-release.
- **Crash (or long suspension) between `mkdir` and the holder write** → the directory records no PID and no timestamp, so it is aged on its own mtime and force-released after the same 60 seconds. A suspended-not-dead creator that resumes after being reaped loses its acquisition at the noclobber holder write and re-enters the poll loop.
- **Release-not-held** → non-zero exit. Two messages: `not currently held by anyone` when no lock directory exists, and a refusal (`records no holder; refusing to guess`, the message naming the lock directory's path in full) for a holder-less directory — reaping that state is the next acquire's job, or a manual `rmdir` when no commit is running. Caller should log and proceed (defensive — typically indicates a programming error rather than a race).

### The lock writes the commit event

Since v10.8.0 the `with` form appends the machine-written `commit` row to `fusion-workbench/orchestrator-events.jsonl` after the wrapped command exits 0 — but only when a commit actually landed (HEAD is read from the repository before and after, never inferred from the command's text), only while `FUSION_SESSION_ID` is exported, and only when the held region carries more than the log itself — the third condition is the paragraph below. The row carries the short hash and subject as `detail`, plus `person`/`checkout` (env-first from the SessionStart export `FUSION_PERSON`/`FUSION_CHECKOUT`, else one run of `bin/fusion-identity`) and `session_id` (from `FUSION_SESSION_ID`); an unresolved value is an absent key, never an empty one. **No caller emits a `commit` event of its own** — a hand-written row beside this one is a duplicate. The emission is best-effort by construction: a failed row never changes the wrapped command's exit code. Since 2026-09-21 "a commit landed" also requires that HEAD be a commit object *created* in the held region, read as a committer date at or after the second the region began: a `git reset` onto an existing commit moves HEAD and writes no row, while an amend or a cherry-pick creates an object and keeps its row (`260918-0834_*_the-lock-reads-any-head-movement-as-a-landed-commit-so-a-reset-inside-the-held-region-writes-a-row.md`); the two residuals, a created commit whose committer date was set before the region and a fast-forward onto commits another party committed after it began, are stated in the script's header and accepted.

**The row travels with the next ordinary commit.** The log is tracked, so it stands modified from the instant the row is appended, and nobody commits it for its own sake: `with` adds it to the next commit made under the lock when git tracks it, it is modified and not in conflict, and the index already holds another path. An untracked log is left alone. Accepted: a finished session may leave the log modified, and another checkout sees the last row one commit later. A log-only commit is made only where a pull or rebase needs a clean tree or a branch switch or merge would overwrite the log (`bin/fusion-campaign sync`, `/fusion:news`, `agents/orchestrator.md` `## Commit`), and **a held region whose only path is the log writes no row**, so that commit settles the tree instead of regenerating the dirt (`260912-2041_*_should-the-commit-lock-skip-its-row-when-the-commit-carries-nothing-but-the-log.md`). The question is put to the repository after the command exits, never predicted from its text.

It is asked of the whole held region, so a command landing a code commit and then a log-only one is owed its row. A merge in the region always writes its row, and so does an empty commit.

### The lock completes a split pair

`with` runs the held command under a `pre-commit` hook of its own (`core.hooksPath`, for the region alone). After the command has staged, that hook adds the other half of each staged control file and narrative pair when that half is untracked or modified, prints `fusion-commit-lock: pair completed, added <path>` on stderr, then runs the project's own hook, whose exit decides. It never adds a deletion (`f38f37d`) or any path outside a staged pair. `--no-verify` and a merge commit get no completion; the script's header states the rest.

## The commit message and the staging list

- **`git reset -q` never runs while git has a merge, cherry-pick, revert, rebase or squash to conclude.** It would delete `MERGE_HEAD` and unstage the other side, and the commit would land with one parent, exit 0 and without the other side's clean changes. The call in `agents/orchestrator.md` `## Commit` skips it while the git directory holds a `*_MSG` file (`MERGE_MSG`, `SQUASH_MSG`), which git writes for each of these and removes with the commit or the abort.
- **The message never sits in a shell string.** An apostrophe in a `-m` argument once cut a message mid-sentence and ran the rest as commands, while `git commit` exited 0. It goes in through a quoted heredoc to `git commit -F -`, or from a file with `-F`.
- **The staging list is written out path by path.** No `-A`, no `-u`, no directory, no glob: a `git add -u` on a directory once took three renamed records out of HEAD and added none of their successors (`f38f37d`).
