# The watch's last case quotes a stderr that a kill from outside does not write

**Moved from:** `261203-0927-the-watchs-last-case-quotes-a-stderr-a-kill-from-outside-does-not-write.md`, re-filed on 2026-12-03 when package `261119-0905-campaign-peers-follow-the-steering-session-and-report-back` closed (plan `261127-2243-plan-fusion-13-6-1-the-four-medium-findings-of-the-closing-review.md`, ruling Q4 and gate-R ruling 4). The text below is the original's.

---
Both case lists end with "Anything else … one sentence quoting its stderr; it stays off". The plan's case table names "a kill from outside" as one of those endings. That ending exits 143 (or 129 or 130) with an empty stderr. The helper header's new enumeration of the report mode's non-zero exits lists 2, 3 and 1 only. It also calls 1 "a watch that could not start", while `outage.mark`'s `writeFileSync` can exit 1 after the watch has started.
---
**Domain:** code
**Severity:** Low
**Filed by:** reviewer, Kai Stalmann <ks@qantr.com>
**Executor:** code-implementer
**Cross-references:** review `261203-0927-reviewer-gate-r-over-13-6-1.md`; analysis `261129-1052-live-check-13-6-1.md` `## 1` (L6 smoke: "exited 143 with an empty stdout and an empty stderr") and `## 5`

**Evidence:**

- `skills/campaign/SKILL.md:160` and `agents/orchestrator.md` (part `catalog/profiles/orchestrator/parts/40a-claude.md`): "one sentence quoting its stderr; it stays off".
- `hooks/campaign.ts` main, the signal loop: `SIGINT` 130, `SIGTERM` 143, `SIGHUP` 129, via `process.exit(code)`. Nothing is written to stderr.
- `bin/fusion-campaign` `## probe and watch`, last paragraph but one: "A non-zero exit prints nothing on stdout and leaves the session unwatched: 2 is …, 3 is …, and 1 is a watch that could not start." The `## Exit codes` table carries no signal row.
- `hooks/lib/campaign-watch.ts` `outageAt`: `mark` calls `writeFileSync` with no `try`, and `reportLoop` calls it on every failed probe. If the directory under `bin/fusion-tmp path` disappears mid-run, the watch exits 1 after it has started.
- Live L6 passed: the session said the watch stopped. The text did not tell it what to say.

**Acceptance:** case 5 in both texts reads "quoting its stderr, or naming its exit where there is none" or equivalent. The helper header's sentence covers the signal exits and does not restrict exit 1 to start-up. Neither text grows past its ceiling.

---
Resolved: 2026-12-16 by code-implementer. Both case lists (`skills/campaign/SKILL.md` Step 9, `agents/orchestrator.md` `## Human approval rules`) read "quoting its stderr, or its notice's exit where there is none", commit 04cd43fe. The header of `bin/fusion-campaign` covers the signal exits and no longer limits exit 1 to start-up, commit 32e41a13.
