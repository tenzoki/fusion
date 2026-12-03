# Campaign Step 9 does not say whether the watch starts after an act that was not pushed

---
Step 9's first sentence turns the watch on at "every use of this command while a campaign is running, after whatever else it did". Since 13.6.1 Step 6's commit route has two endings that do not push, and the text does not say whether Step 9 follows either of them. A session can read it two ways, and the live check showed one: after a rejected `resume` push the steering session did not restart its watch and did not say so.
---
**Domain:** code
**Severity:** Medium
**Filed by:** reviewer, Kai Stalmann <ks@qantr.com>
**Executor:** code-implementer
**Cross-references:** review `261203-0927-reviewer-gate-r-over-13-6-1.md`; plan `261127-2243-plan-fusion-13-6-1-the-four-medium-findings-of-the-closing-review.md` gate R; analysis `261129-1052-live-check-13-6-1.md` `## 6. What to watch for`, last bullet

**Evidence:**

- `skills/campaign/SKILL.md:160` (part `catalog/profiles/skill-campaign/parts/09-claude.md`): "Every use of this command while a campaign is running turns the watch on, after whatever else it did". The text does not say where "running" is read. After a rejected `resume`, the campaign is `running` in this checkout's working tree and `paused` at the remote.
- `skills/campaign/SKILL.md:137` (part `07-claude.md`): "If that exits non-zero, the act is written and not committed: quote the stderr and stop." Read one way, "stop" ends this use before Step 9. Read the other way, it ends only the route, and "after whatever else it did" still applies.
- Same line: "On any other page, say the act is committed here and not pushed … for the user to resolve." Nothing follows. Step 9 is neither named nor excluded.
- `bin/fusion-campaign` `## sync`, step 5: when any tracked path other than the event log is dirty, the rebase is skipped and the push is tried as a fast-forward only. The route leaves the user's staged work in place by design. So in a steering checkout with any dirty tracked file, every act lands on the rejected page as soon as a peer has pushed since the last fetch. This is the ordinary path, not an edge.
- Third instance, the same sentence pair, carried into 13.6.1's rewrite: with two live campaigns, a `pause` or `end` of one meets "Stop it after a `pause` or `end`" (`SKILL.md:162`) and "while a campaign is running turns the watch on" (`:160`). Both apply. "A `campaign=` row ends the watching" (`:160`) ends it for the campaign that is still running too.
- `docs/campaign.md` `## The two watches`, the steering bullet, repeats "while a campaign runs".

**Effect:** the steering session can be left without a watch, and the user is told only that the act was not pushed. While the session is unwatched, a lane peer waiting on an answer (orchestrator part `40a-claude.md`) waits until the next `/fusion:campaign`. This is the same class of failure as B1 (`261126-2111-a-report-mode-watch-that-exits-with-none-of-its-rows-dies-silently.md`).

**Acceptance:** Step 9 says which reading holds after each non-push ending: the commit command exiting non-zero, a `sync` page that is not a push, and a `pause` or `end` while another campaign stays live. It says this either by naming where "running" is read or by stating "the watch stays off" in the sentence the user already gets. `docs/campaign.md` `## The two watches` agrees. `skills/campaign/SKILL.md` stays within its ceiling. The user rules which reading holds before the text is written.

Resolved: plan `261127-2243-plan-fusion-13-6-1-the-four-medium-findings-of-the-closing-review.md` gate R, user ruling 1a of 2026-12-03. `skills/campaign/SKILL.md` `## Step 9: the watch` now reads "running" in this checkout's working tree: "**Every use of this command while a campaign runs in this checkout's working tree turns the watch on**, after whatever else it did, pushed or not". The three non-push endings: the commit command exiting non-zero (Step 6 now says "quote the stderr. Else run …", with no "stop") and a `sync` page that is not a push both leave the act in the working tree, so the watch is on; a `pause` or `end`, pushed or not, stops it when it leaves no campaign running there ("Stop it (`TaskStop`) when a use leaves no campaign running in the working tree, or when the user asks."), and leaves it on while another campaign still runs. A `campaign=` row no longer ends the watching for every campaign: after rows the watch restarts "while a campaign runs in the working tree". `docs/campaign.md` (the command paragraph and `## The two watches`, steering bullet) agrees. The skill measures 20 948 bytes against its 20 951 ceiling. Source parts: `catalog/profiles/skill-campaign/parts/07-claude.md`, `09-claude.md`.
