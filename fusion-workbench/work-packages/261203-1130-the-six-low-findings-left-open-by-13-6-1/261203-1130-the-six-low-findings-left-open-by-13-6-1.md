# The six low findings left open by 13.6.1

## Directive

Fix the six Low findings that fusion 13.6.1 named in its release commit (`673292fb`) and did not fix: three from 13.6.0's closing review (`261126-2111-reviewer-closing-pass-over-13-6-0.md`, B2, B3, B4) and three from 13.6.1's gate R (`261203-0927-reviewer-gate-r-over-13-6-1.md`, L1, L2, L3). Each is re-filed in this package's `issues/` store, citing the original it replaces. The item is reached when each is fixed or ruled out by the user, and the fix ships in a release.

## The user's words

On 2026-11-28, ruling Q4 of plan `261127-2243-plan-fusion-13-6-1-the-four-medium-findings-of-the-closing-review.md`: "4 b", the three closing-review Lows move to a new package when package `261119-0905-campaign-peers-follow-the-steering-session-and-report-back` closes. On 2026-12-03, gate-R ruling 4: "4 ja", the three gate-R Lows are named in the release message and move with them.

## The six

1. B2: the outage file goes stale within one watch when `--interval` is at most the remote timeout.
2. B3: the report-mode fetch passes git's stderr on every failed delta, and its timeout has no test.
3. B4: the campaign watch copies the overview's question-row format instead of sharing it.
4. L1: the campaign commit route names two path sources and checks only the apostrophe, not `"`, `$`, backtick or `\`; the orchestrator's route has the same gap.
5. L2: a steering write of unchanged bytes is reported as written and not committed.
6. L3: the watch's last case quotes a stderr that a kill from outside does not write, and the helper header's list of non-zero exits omits signal exits.

## Also seen, not filed

The live check of 13.6.1 (`261129-1052-live-check-13-6-1.md`, F2): after a rejected push the steering session told the user to integrate the remote's commits, while the actual block was `sync`'s `deferred=` rows for dirty tracked files; the skill does not say what `deferred=` asks of the user. Whether it becomes an issue here is the planner's call.

## Mode

Ordinary. Unclaimed when filed.

## Out of scope

`skills/campaign/SKILL.md` has 3 bytes of head-room and `agents/orchestrator.md` none; a text fix here pays inside its own part or takes a user ruling on head-room.
