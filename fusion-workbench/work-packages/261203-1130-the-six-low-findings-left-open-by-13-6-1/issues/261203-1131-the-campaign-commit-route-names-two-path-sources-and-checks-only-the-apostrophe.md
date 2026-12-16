# The campaign commit route names two path sources and checks only the apostrophe

**Moved from:** `261203-0927-the-campaign-commit-route-names-two-path-sources-and-checks-only-the-apostrophe.md`, re-filed on 2026-12-03 when package `261119-0905-campaign-peers-follow-the-steering-session-and-report-back` closed (plan `261127-2243-plan-fusion-13-6-1-the-four-medium-findings-of-the-closing-review.md`, ruling Q4 and gate-R ruling 4). The text below is the original's.

---
Step 6 defines each `<path>` of the commit route as `WORKBENCH` joined to "a written file's workbench-relative path (`path=`, or the `.md` beside it)". Step 5 sends through that route the `set-mode` control files, which are neither of those two. Each path is double-quoted inside a single-quoted `bash -c` string, and only a `'` is an approval matter. A `"`, `$`, backtick or `\` in the user's project location still breaks the command or expands inside it.
---
**Domain:** code
**Severity:** Low
**Filed by:** reviewer, Kai Stalmann <ks@qantr.com>
**Executor:** code-implementer
**Cross-references:** review `261203-0927-reviewer-gate-r-over-13-6-1.md`; issue `261126-2111-the-steering-commit-route-drops-the-orchestrators-apostrophe-check-on-its-absolute-paths.md` (resolved by step 2, of which this is the remainder)

**Evidence:**

- `skills/campaign/SKILL.md:137` (part `catalog/profiles/skill-campaign/parts/07-claude.md`): "(`path=`, or the `.md` beside it)". The "or" can be read as a choice between the two, while Step 8 (`:156`) needs both files of the pair.
- `SKILL.md:120` (part `06-claude.md`): "commit what was written, the lanes and each `set-mode` control file, by Step 6's commit route". Each control path is `$OUT_PACKAGES/<container>/package.json`, which is neither `path=` nor a `.md`. Live row L4 passed on option 3, where no `set-mode` file is written. Option 1 was not run.
- Quoting: inside `bash -c '… "<path>" …'`, bash still expands `$` and backticks within the double quotes, and a `"` ends the quoting. The orchestrator's Step 4 sub-step 5 (part `37-claude.md`) has the same gap.

**Acceptance:** the route's path rule names every source its callers pass: `path=`, the `.md` beside an answer's `.record.json`, and each `set-mode` `--record`. A path holding any of `'`, `"`, `$`, a backtick or `\` is an approval matter, or the paths are passed so that bash cannot expand them. The orchestrator's sub-step 5 is changed the same way, or a reason for the difference is recorded. Each text stays within its ceiling.

---
Resolved: 2026-12-16 by code-implementer, commit 04cd43fe. Step 6 of `skills/campaign/SKILL.md` names `path=`, the `.md` beside an answer's `.record.json` and every `set-mode` `--record`, and passes each path as its own single-quoted argument, so only a `'` stays an approval matter. Step 4 sub-step 5 of `agents/orchestrator.md` does the same; commit 0e2984eb carries the form to the session-end commit, `skills/commit` and `skills/cleanup`. Checked through the real commit lock in scratch repositories.
