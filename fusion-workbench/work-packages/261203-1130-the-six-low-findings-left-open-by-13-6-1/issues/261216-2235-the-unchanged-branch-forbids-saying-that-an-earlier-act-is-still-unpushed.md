# The `unchanged` branch of the campaign commit route forbids saying that an earlier act is still unpushed

Step 6 tells the steering session that after `unchanged` it says "what `state=` says, never that the act is unpushed". In the repeat case that statement can be true, and the sentence forbids it.
---
**Domain:** code
**Severity:** Low
**Filed by:** reviewer, Kai Stalmann <ks@qantr.com>
**Executor:** code-implementer
**Cross-references:** review `261216-2235-reviewer-closing-pass-over-the-six-low-findings.md`; issue `261203-1131-a-steering-write-of-unchanged-bytes-is-reported-as-written-and-not-committed.md`, whose fix introduced the sentence (`04cd43fe`)

**Evidence:**

- `skills/campaign/SKILL.md:137` (part `catalog/profiles/skill-campaign/parts/07-claude.md:17`): "`unchanged` is no failure: say that nothing needed committing and what `state=` says, never that the act is unpushed. Else only `state=ok` with a `pushed=` line …".
- The issue that asked for the branch names the case itself: an unchanged write "also follows an earlier act whose push was rejected and that the user re-runs". There the earlier commit holds the act and is not on the remote.
- `hooks/lib/campaign-sync.ts` `sync` pushes whatever the branch is ahead by and knows nothing of the act, so it can again end in `rejected`, `conflict` or `fetch-failed`. The session then quotes the state and may not say what it means for the act. Inference from text and code; no live run was made.

**Acceptance:** after `unchanged`, the text lets the session say that an earlier commit of this act may still be unpushed when `state=` is anything but `ok`, and still forbids calling the act uncommitted. On `state=ok` nothing about an unpushed act is said. The part stays within its ceiling.

---
Resolved: 2026-12-17 by code-implementer. After `unchanged`, Step 6 of `skills/campaign/SKILL.md` never calls the act uncommitted and, on any state but `ok`, adds that an earlier commit of it may still be unpushed. The two rules after it open with "After a commit", so they no longer reach the `unchanged` case. The file keeps its 20948 bytes. Shipped in 13.6.3.
