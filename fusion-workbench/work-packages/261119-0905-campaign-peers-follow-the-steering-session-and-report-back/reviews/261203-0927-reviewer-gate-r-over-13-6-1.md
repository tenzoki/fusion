# Review: gate R over the 13.6.1 fix range

**Filed by:** reviewer, Kai Stalmann <ks@qantr.com>
**Reviewed-range:** `1a538959..1d7d399c`
**Not-opened:** none
**Domain:** code
**Plan:** `261127-2243-plan-fusion-13-6-1-the-four-medium-findings-of-the-closing-review.md`, gate R
**Prior review:** `261126-2111-reviewer-closing-pass-over-13-6-0.md`
**Carried not-opened:** three files on that review's list changed in this range: `hooks/dist/lib/campaign-watch.js`, `hooks/lib/__tests__/fixtures/surface-growth.golden` and `hooks/lib/__tests__/reference-resolution-lint.test.ts`. All three were opened here. The rest of that list did not change in this range and stays as that review left it.

`1a538959` is `v13.6.0`. The range holds five code commits: `d6dd479f`, `549897a2`, `cf0b069c`, `3a199610` and `1d7d399c`, which touch the 18 files of `git diff --stat v13.6.0..1d7d399c -- . ':!fusion-workbench'`. Each of the 18 was opened at least at its changed hunks with their context. `hooks/lib/campaign-watch.ts`, `skills/campaign/SKILL.md` Steps 5 to 9 and the `bin/fusion-campaign` sections `## Output of a steering write`, `## sync`, `## Output of sync`, `## probe and watch` and `## Exit codes` were read in full.

## Summary

The helper half is correct. The catch in `reportLoop` does what the plan says, the new test fails without it and passes with it, and `hooks/dist` is byte-identical to a fresh compile. The pathspec commit behaves as the text promises, which I re-checked in scratch. The steering text still has one two-readings gap: Step 9 does not say whether the watch starts after a commit-route ending that does not push. That is Medium, and by the plan's rule it blocks step 6 until the user rules. Three Lows remain.

## Totals

| Severity | Count | Findings |
|---|---|---|
| Critical | 0 | |
| High | 0 | |
| Medium | 1 | M1 |
| Low | 3 | L1, L2, L3 |

## Findings by theme

### The watch's start and end

**M1, Medium: Step 9 does not say whether the watch starts after an act that was not pushed.** Issue `261203-0927-campaign-step-9-does-not-say-whether-the-watch-starts-after-an-act-that-was-not-pushed.md`.

- `skills/campaign/SKILL.md:160`: "Every use of this command while a campaign is running turns the watch on, after whatever else it did". After a rejected `resume`, the campaign runs in the working tree and is paused at the remote. The text does not say where "running" is read.
- `SKILL.md:137`: "quote the stderr and stop" can end the use before Step 9 or end only the route. "for the user to resolve" names no next step.
- With two live campaigns, `:162` ("Stop it after a `pause` or `end`") and `:160` both apply. "A `campaign=` row ends the watching" also ends the watch for the campaign that is still running. This instance predates 13.6.1, but the sentence was rewritten in this range.
- This is the ordinary path, not an edge. `sync` skips the rebase when any tracked path other than the event log is dirty (`bin/fusion-campaign` `## sync`, step 5). The new route deliberately leaves the user's staged work in place. So a steering checkout with any dirty file is rejected whenever a peer has pushed since the last fetch.
- **Judging the user's observation 1:** after the rejected `resume` push, the session did not restart its watch. That is one of the two readings the text allows, so the text is at fault, not the session. It is the class of failure B1 was filed for: a session left unwatched, and nobody says so.
- Fix direction: the user picks the reading. Either state where "running" is read, or add "the watch stays off" to the sentence the user already gets on a non-push page. Then the text states it for each of the three non-push endings.

**L3, Low: the last case quotes a stderr that a kill from outside does not write.** Issue `261203-0927-the-watchs-last-case-quotes-a-stderr-a-kill-from-outside-does-not-write.md`.

- `hooks/campaign.ts` maps SIGTERM to `process.exit(143)` and writes no stderr. Live L6 passed, but the text gave the session nothing to quote.
- The header's new enumeration lists 2, 3 and 1 only, and calls 1 "could not start". `outageAt().mark` can throw (`writeFileSync`, no `try`) after the watch has started.

**Judging the user's observation 2, not a defect:** after a landed push, the watch restarted `--since` the head before the session's own push. That head is `sync`'s `head=`, "the fetched head, before the rebase" (`bin/fusion-campaign` `## Output of sync`), and so it is the literal "last head= read". It is also the correct base. A later base would hide any peer commit that `sync` rebased under the session's own commit. The session's own push then counts as a move. It prints nothing unless it carries a row (`hooks/lib/campaign-watch.ts` `## The report mode`). The rows it could carry are limited. `campaign=` comes only from a campaign that left `running`, and after the session's own `pause` or `end` the watch is stopped anyway. inference: an own `lanes`, `move` or `reassign` that makes a lane's next package ready would wake the session with `new-ready=` for its own act. The analyst built P2 to avoid exactly that in L4. Telling the user is harmless, so nothing is filed.

### The commit route

**What holds.** I ran the route in scratch, in a repository whose path has a space, with an unrelated file staged and one new and one modified file to commit:

- `git add "<p1>" "<p2>" && git commit -F <msg> -- "<p1>" "<p2>"` exits 0.
- `git show --name-only HEAD` lists exactly the two paths.
- `git diff --cached --name-only` still lists the unrelated file.

This matches the plan's `## Approach` and the analyst's L1 smoke. `fusion-commit-lock` does not touch the index.

**L1, Low: the route names two path sources, and its quoting checks only `'`.** Issue `261203-0927-the-campaign-commit-route-names-two-path-sources-and-checks-only-the-apostrophe.md`.

- `SKILL.md:137` names "(`path=`, or the `.md` beside it)". Step 5 (`:120`) sends `set-mode` control files through the same route, and those are neither.
- Inside `bash -c '…"<path>"…'`, a `"`, `$`, backtick or `\` in the project location is unchecked. The orchestrator's sub-step 5 has the same gap.

**L2, Low: a write of unchanged bytes is reported as "written and not committed".** Issue `261203-0927-a-steering-write-of-unchanged-bytes-is-reported-as-written-and-not-committed.md`.

- Reproduced: on an unchanged path, `git commit -- <path>` exits 1 with an empty stderr. Its stdout lists the user's staged file under "nicht zum Commit vorgemerkt", although `git status --short` still shows it staged.
- The route then skips `sync`.
- It is reachable through `lanes` from an equal proposal, which the analyst measured.

**Considered, not filed:** in Step 6, the sentence ending with the next-commit line is scoped to "this step's act". So Steps 5 and 8, which cite the route, may end either with that sentence or with a plain "pushed". The run sheet's L4 accepts both. Both are true statements, so this is not a defect.

### `reportLoop`'s catch and its test

- `hooks/lib/campaign-watch.ts` `reportLoop`: the `try` wraps only `deps.delta(seen)`, as step 1 specified. A throw becomes `{ failed: "unread" }`, and its message, newline-terminated, replaces the probe's stderr for that turn. The outage rule then decides the output: printed once, and silent while the state file is fresh. The last head is not advanced. The probe and start-up are not caught.
- inference: the catch also turns a programming error inside `reportRows` (a `TypeError`) into `failed=unread`, carrying the message and not the stack. That error is told once and then stays silent while it lasts. The plan's `## Risks` accepts this for a persistent cause, so it is not filed. A reader of the stderr line cannot tell a fusion bug from a remote fault.
- Test `campaign-watch.test.ts`, "a move whose extraction throws …": I ran it, and it passes in 9.8 s. It discriminates. Before the fix, the same setup exits 1 with no stdout, so `[["failed=unread"], 0, true]` fails. The restart with the same `--since` and no shim yields `[newQ3, head=<asked>]`.
- Not covered by the test: the silence on a restart while the shim still fails. The analyst's L5 smoke showed it, and the existing outage cases cover the rule.
- `hooks/dist/lib/campaign-watch.js` and `.d.ts`: `cmp` against `npx tsc --outDir <scratch>` shows both equal.

### The orchestrator's `40a` lane wait

- Read against the case table row by row. All five cases are present, none twice, and "first case that holds wins" precedes them. The analysis's `## 5` reached the same result.
- I found no second reading. "Else restart … if a `question=` row of this checkout is open" has no stated outcome when no such row is open. 5a's resumption of the set-aside work covers that case.
- `agents/orchestrator.md` is at 98 663, which is the ceiling. The golden records that. The plan's draft said 98 662.

### Docs against code

- `docs/campaign.md` `## What travels` and `## Questions go to the steering session`: delivery is now conditioned on a landed push, and the route by paths is described correctly. Every "within about 5 minutes" (`:38` and `:77`) is conditioned on a push, as step 4's acceptance requires.
- `docs/campaign.md` `## The two watches`: the three restarts and the any-other-ending sentence match both texts and the helper header. The steering bullet carries M1's "while a campaign runs".
- `bin/fusion-campaign` `## probe and watch`: the `failed=` row and the exit-0 sentence match the code. The non-zero enumeration is L3.
- `README-hooks.md` roster row: matches the code.
- `docs/upgrading-to-v13.md`: "exits with something to act on or an outage to report, and the session starts it again". This is slightly broad, because case 5 and `campaign=` do not restart, but in the context of a permission instruction it is not false. Not filed.
- `skills/help/SKILL.md` still says that every act "is committed and pushed in the turn". That is step 6's paragraph, outside this range.

## Cross-cutting observations

- **Every remaining finding sits where the route meets the watch.** 13.6.1 made the route honest about delivery, but the watch's text was not told what an undelivered act means for it. M1 and L2 are both endings of the route that Step 9 never names.
- **L1's quoting gap is shared with the orchestrator's sub-step 5.** That is the template the skill copied. A fix belongs in both texts or in neither.
- **Bytes.** `skills/campaign/SKILL.md` is 20 949 against the 20 951 ceiling. The plan's draft measured 20 872. The `skills/` surface grew by those 33 bytes, which stay inside the body ceiling Q2 bound. The fix for M1 has 2 bytes of head-room in the skill, so it has to be paid by a cut in the same part.
- **Records.** The six issues of the plan's `## Directive` table carry `Resolved:` lines and stand `open`. The `closed` transitions are the dispatcher's.

## Recommended sequencing

1. **Blocks step 6 until the user rules (plan gate R):** M1. The user chooses the reading. Then a cut-neutral edit of `09-claude.md` (and `07-claude.md` where "stop" is meant), plus the steering bullet of `docs/campaign.md`.
2. **Do not block, and are named in the release commit message:** L1, L2 and L3. L2 and L3 cost a sentence each in the texts and the header. L1 touches the orchestrator at zero head-room and is better taken with the B2 to B4 package under Q4.
