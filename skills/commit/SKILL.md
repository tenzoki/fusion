---
description: Commit changes with AI-generated message
argument-hint: "[--all] [--amend]"
allowed-tools: [Bash, Read, Glob, AskUserQuestion]
---

# Commit Command

When the user invokes `/fusion:commit`, help them commit their changes with a well-crafted commit message.

## Process

1. **Check current state**
   ```bash
   git status
   git diff --cached --stat
   git diff --stat
   ```

2. **Select what to commit — do NOT stage yet**
   - Anything already staged when the workflow starts is part of the commit; note it.
   - Show the unstaged changes and ask which to include: all, specific files, or cancel
   - If `--all` flag provided, include all changes automatically
   - Record the selected paths as a list. Run **no** `git add` here — staging
     happens inside the locked step 6. Parallel sessions share one `.git/index`,
     and `git commit` commits the whole index: files staged now would sit
     unprotected across the confirmation window below, where any parallel
     committer holding the lock would absorb them into its own commit.

3. **Analyze changes**
   - Read what will be committed: `git diff --cached` for anything already
     staged, plus `git diff -- <selected paths>` (and the content of selected
     untracked files) for the rest
   - Understand what was modified, added, deleted
   - Identify the type: feature, fix, refactor, docs, test, chore, etc.

4. **Generate commit message**

   Follow conventional commits format:
   ```
   <type>(<scope>): <subject>

   <body>

   Co-Authored-By: Claude <noreply@anthropic.com>
   ```

   Types:
   - `feat`: New feature
   - `fix`: Bug fix
   - `refactor`: Code change that neither fixes a bug nor adds a feature
   - `docs`: Documentation only
   - `test`: Adding or updating tests
   - `chore`: Maintenance, dependencies, config

   Subject line:
   - Imperative mood ("Add feature" not "Added feature")
   - No period at end
   - Max 50 characters

   Body:
   - Explain what and why (not how)
   - Wrap at 72 characters
   - A few sentences at most — the records carry the narrative

5. **Show message and confirm**
   - Display the proposed commit message
   - Ask user to confirm, edit, or cancel

Steps 6 and 7 are headed sections, not items of the list above: step 6 shows a
here-document at column 0, which would end it. The procedure is still
seven steps in order.

### 6. Stage and commit as one held pair

Write the confirmed message to a scratch file, then run stage and commit as a
single command under the project's commit lock — it serialises access to the
shared git index against any parallel session
(`rules/commit-lock.md` `## Commit lock`; the `with` form acquires,
runs, and releases on any exit). The pair must be held together: the lock only
defends against commit absorption if no path is staged outside it.

**`<msg-file>` is `~/.fusion-tmp/<checkout-id>/fusion-commit-msg-<something-unique>.txt`**,
written absolute, in the directory `"$FUSION_PLUGIN_ROOT/bin/fusion-tmp" path`
prints (stop if it fails), and nowhere else. Never inside `fusion-workbench/`: the workbench is the
tree `git status` reports on, so a message file written there survives as a
leftover. Measured — `fusion-workbench/.commit-msg-tmp`, holding one commit's
message, at a path no helper in `agents/`, `skills/`, `bin/` or `hooks/` names
(`260811-0114_*_the-queue-rebuild-and-its-history-file-never-entered-a-commit-and-survive-only-in-the-working-tree.md`).
`hooks/lib/staging-drift.ts` reads a commit-message-shaped file under the
workbench as a fault and says so — scoped to what no artefact store owns, so a
record you authored *about* commit messages is not mistaken for one.

Write the scratch file with a **quoted** heredoc delimiter, so the shell expands
nothing in the message — a body written under a bare `<<EOF` still substitutes
`$var` and runs backtick commands.

The block below sits at column 0 deliberately, and every copy must too. A
here-document opened with `<<` ends only at a terminator that is the whole
line, at column 0, with nothing before it — `<<-` strips leading **tabs**
only, never spaces, so no operator rescues an indented copy.
An indented terminator is never matched and the heredoc runs to EOF; an
indented body line puts those same leading spaces on that line of the commit
message, subject line included.

```bash
cat > '<msg-file>' <<'FUSION_MSG_EOF'
<the confirmed message, verbatim>
FUSION_MSG_EOF
```

The message reaches `git` only as `-F <msg-file>`. It is never an argument on a
command line, so apostrophes in it cannot end a quoted string. The message
file and each path are single-quoted arguments of their own: on a path holding
a `'`, stop and ask the user.

```bash
"$FUSION_PLUGIN_ROOT/bin/fusion-commit-lock" with commit -- bash -c 'git add -- "$@" && git commit -F "$0"' '<msg-file>' '<absolute-path>' '<absolute-path>'
```

**Write the staging paths absolute.** `with` `cd`s to the workbench root — the
directory that holds `fusion-workbench/` — before running the command after
`--`. The selection recorded in step 2 is relative to the git toplevel, and the
layout permits the workbench root to sit below it, in which case every relative
path in that selection misses.

Only when there is nothing to stage (everything to commit was already staged
before the workflow started) does the bare form apply:

```bash
"$FUSION_PLUGIN_ROOT/bin/fusion-commit-lock" with commit -- git commit -F '<msg-file>'
```

**Then commit the event log alone.** The commit just landed appended a `commit`
row to `fusion-workbench/orchestrator-events.jsonl`. Stage that one absolute
path in a second `with commit --` acquisition: a held region whose only path
is the log emits no row
(`rules/commit-lock.md` `### The lock writes the commit event`), so it settles
the log rather than regenerating it.

### 7. Show result

- Display commit hash
- Show `git log -1 --oneline`

## Flags

- `--all`: Include all changes (staged inside the locked step 6, not earlier)
- `--amend`: Amend the previous commit (use with caution)

## Safety

- Never commit sensitive files (.env, credentials)
- If amending, warn user about implications
