A checkout no longer learns that a campaign was opened elsewhere
---
Medium. `campaign=live` reads the local tree only. Nothing on the default path fetches any more, so a checkout whose tree is older than the campaign works on as if there were none.
---
**Filed by:** reviewer, Kai Stalmann <ks@qantr.com>

Until 14.0.0 every session ran `fusion-campaign sync --read` at its start and `sync` after each commit (`git show 2d41b0be:agents/orchestrator.md`, `## Setup` step 5 and `### Step 4`, 5a); both fetch. Now both hang on `campaign=live`, which `hooks/session-scope.ts` reads from `campaigns/*/campaign.json` on disk.

Scenario: the steering checkout opens a campaign, assigns checkout B a lane and pushes. B's session starts, or goes on, on its older tree. No line is printed, B never syncs, never pushes, and does not see a later pause either. The overview shows B silent.

The plan chose the local read on purpose (step 2), so that a start costs no call. Its consequence is stated nowhere: `docs/campaign.md` says only "Tell a session opened in a lane to work it", and `docs/upgrading-to-v14.md` does not name it. Read from the code, not run over a remote.

Direction: tell the user in `docs/campaign.md` and in the reply of `open` and `reassign` that each checkout must pull and start a new session once; or a fetch at start only where the workbench has a campaigns store or an upstream.

**Shown fixed by:** the steering user is told the step, or a stale checkout reports the campaign at its next start.

---
Resolved: the campaign skill and docs tell the steering user that other checkouts must pull and start a new session; no fetch at session start, by choice
