# The report-mode fetch passes git's stderr on every failed delta, and its timeout has no test

**Moved from:** `261126-2111-the-report-mode-fetch-passes-gits-stderr-on-every-failed-delta-and-its-timeout-has-no-test.md`, re-filed on 2026-12-03 when package `261119-0905-campaign-peers-follow-the-steering-session-and-report-back` closed (plan `261127-2243-plan-fusion-13-6-1-the-four-medium-findings-of-the-closing-review.md`, ruling Q4 and gate-R ruling 4). The text below is the original's.

---
On a move whose fetch fails, `fetchRef` passes git's stderr straight through, on every probe of the outage, while the first `failed=` warns with the probe's stderr, which is empty there. The header promises git's stderr once. The fetch's 60 s bound is not exercised by any test.
---
**Domain:** code
**Filed by:** reviewer, Kai Stalmann <ks@qantr.com>
**Executor:** code-implementer
**Cross-references:** review `261126-2111-reviewer-closing-pass-over-13-6-0.md`

**Evidence:** `hooks/lib/campaign.ts:502` (`stdio: ["ignore", "ignore", "inherit"]`); `hooks/lib/campaign-watch.ts:307-308` (the delta's failure carries no stderr) and `:322` (`warn` of the probe's stderr); `bin/fusion-campaign` `## probe and watch`, the `failed=` row of the report mode ("git's stderr once with it"). `hooks/lib/__tests__/campaign-watch.test.ts:318-322` hangs `uploadpack`, which stops the `ls-remote` first, so the fetch's `timeout` in `fetchRef` is never reached.

**Acceptance:** in report mode the fetch's stderr is captured and passed on once with the first `failed=` of the outage, and a test hangs the fetch while `ls-remote` answers and sees `failed=fetch-failed` within the bound.
---
Resolved: 2026-12-15 by code-implementer. With a `timeoutMs`, `fetchRef` in `hooks/lib/campaign.ts` captures the fetch's stderr and returns it on a failure, with a line naming the bound where the fetch was killed; `reportLoop` passes it on with the first `failed=` of the outage and not again. Unbounded callers still pass it through. Pinned in `hooks/lib/__tests__/campaign-watch.test.ts` by the "a move whose fetch fails" case (stderr once over two watches) and by "a remote call that never answers is failed=fetch-failed within the bound, the fetch as the ls-remote, and once over successive probes at an interval shorter than the bound", which also fails with the fetch's timeout removed.
