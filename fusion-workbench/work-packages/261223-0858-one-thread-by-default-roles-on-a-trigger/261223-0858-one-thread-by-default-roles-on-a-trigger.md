# Turn fusion's default round: one thread does the work, roles run on a trigger

## Directive

fusion's default path costs 15 to 17 times plain Claude Code, because planner, implementer, reviewer and orchestrator each go over the same work and half of all calls are bookkeeping. This item rebuilds the default: the main session plans, builds and tests by itself on a short core, writes decision records, and lands each finished piece of work in one commit. Planner, reviewer and the other roles run on the user's request or on a stated trigger. Discuss, campaign, messaging over git and decision records stay. It is reached when an ordinary task runs from request to commit with no subagent, no plan record, no hand-written event row and no separate event-log commit, when the core an ordinary session loads is a small fraction of today's 99 KB prompt, and when the suite passes. The cost factor is measured later and decides nothing here.

## The user's words

> das passt zu meiner einschätzung. der umbau ist nötig.
> es ist erst mal egal ob es das 1,5 fache oder der 2,5 fache wird, die messung machen wir später.
> mache einen plan für den umbau uns setze in autonom um.

Evidence and the recommendation the user agreed to: the token report of 2026-12-22 (kept on the user's machine), "Second addendum".

## Closure

Done on 2026-12-23, in the release commit of fusion 14.0.0. The hashes this file and the reviews name belong to the local commits that were joined into it before publication. The token report cited above stays on the user's machine, because it holds spend figures.

The plan's stop conditions, not put to the user because the package is autonomous:

- `wc -c agents/orchestrator.md` prints at most 16,384.
- The hooks and catalog suites pass, with test counts reported.
- The trial of step 7 showed request to commit with no subagent and no log-only commit.
- `plugin.json` reads 14.0.0, and no tag or push was made.

The review of `2d41b0be..62333322` returned "revise" with five filed issues and five low findings. All ten are fixed in `73473718`. No review opened that commit.

Still open: the cost against plain Claude Code, which the user put off; a trial of a campaign over a real remote.
