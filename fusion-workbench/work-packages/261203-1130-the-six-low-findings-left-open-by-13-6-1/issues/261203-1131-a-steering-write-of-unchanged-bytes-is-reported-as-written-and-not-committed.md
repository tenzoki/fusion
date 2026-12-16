# A steering write of unchanged bytes is reported as "written and not committed"

**Moved from:** `261203-0927-a-steering-write-of-unchanged-bytes-is-reported-as-written-and-not-committed.md`, re-filed on 2026-12-03 when package `261119-0905-campaign-peers-follow-the-steering-session-and-report-back` closed (plan `261127-2243-plan-fusion-13-6-1-the-four-medium-findings-of-the-closing-review.md`, ruling Q4 and gate-R ruling 4). The text below is the original's.

---
When a write leaves its file byte-identical, `git commit -F <file> -- <path>` exits 1, with an empty stderr and git's status text on stdout. The route then says "the act is written and not committed: quote the stderr and stop". So it reports a non-event as a failure, has nothing to quote, and skips `sync`, which would have pushed any earlier commit that is still unpushed. git's stdout in that case lists what the user staged under "changes not staged for commit". A session that quotes it would misreport the user's index.
---
**Domain:** code
**Severity:** Low
**Filed by:** reviewer, Kai Stalmann <ks@qantr.com>
**Executor:** code-implementer
**Cross-references:** review `261203-0927-reviewer-gate-r-over-13-6-1.md`; analysis `261129-1052-live-check-13-6-1.md` `## 1. What was built`, the P2 row ("A cut equal to the stored lanes writes the same bytes, and committing an unchanged file does not exit 0")

**Evidence:**

- `skills/campaign/SKILL.md:137`: "If that exits non-zero, the act is written and not committed: quote the stderr and stop."
- Reproduced in scratch at 261203 (git 2.x, German locale). `git add "<p>" && git commit -F msg -- "<p>"` on an unchanged tracked `<p>`, with another file staged, gives exit 1 and an empty stderr. stdout reads "Änderungen, die nicht zum Commit vorgemerkt sind: … u.txt … keine Änderungen zum Commit vorgemerkt". `git status --short` afterwards still shows `M  u.txt` (staged).
- Reachable: `lanes` from a proposal equal to the stored lanes, measured by the analyst. It also follows an earlier act whose push was rejected and that the user re-runs.

**Acceptance:** Step 6 separates "nothing to commit" from a failed commit. One way is to test `git diff --quiet HEAD -- <paths>` first and go straight to `sync`. Another is to treat exit 1 with an empty stderr as nothing to commit. Either way, the case reaches `sync` and is not reported as a failure. The text stays within its ceiling.

---
Resolved: 2026-12-16 by code-implementer, commit 04cd43fe. The commit route of `skills/campaign/SKILL.md` Step 6 tests the staged state of its own paths after `git add`: unchanged bytes print `unchanged`, exit 0 and go on to `sync`, and a new file is still committed. The sentence about what to say after `unchanged` is too strict for a repeated act whose push was rejected; that is issue `261216-2235-the-unchanged-branch-forbids-saying-that-an-earlier-act-is-still-unpushed.md`.
