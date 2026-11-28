# The steering commit route reads no sync result and reports an unpushed answer as delivered

---
`skills/campaign/SKILL.md` Step 6 ends the commit route with "then `sync`, which pushes", and Step 8 then tells the user "the peer reads it within about 5 minutes". Neither step reads what `sync` printed.
---
**Domain:** code
**Filed by:** reviewer, Kai Stalmann <ks@qantr.com>
**Executor:** code-implementer
**Cross-references:** review `261126-2111-reviewer-closing-pass-over-13-6-0.md`; spec `261119-1102-spec-campaign-peers-follow-the-steering-session-and-report-back.md` C3 criterion 3

**Evidence:** `catalog/profiles/skill-campaign/parts/07-claude.md:17` (rendered `skills/campaign/SKILL.md:137`), `parts/08-claude.md:10` (rendered `:156`). `sync` can end without a push: `state=rejected` exit 11 (`hooks/lib/campaign-sync.ts:324-325`), `state=conflict` exit 10 (`:316`), `fetch-failed` exit 6, and `deferred=` rows with the rebase skipped while another tracked path is dirty (`:295`, `:309`), after which a fast-forward push to a remote that peers moved is rejected. `agents/orchestrator.md` Step 4 sub-step 5a handles every one of these; the skill handles none. `docs/campaign.md` (`## Questions go to the steering session`) repeats the unconditional sentence.

**Acceptance:** Steps 6 and 8 read `sync`'s `state=` and `pushed=` lines. Only `state=ok` with the commit in `pushed=` leads to "the peer reads it within about 5 minutes". Every other state is reported to the user in git's words, as 5a does, with the act or answer standing committed but not pushed. The skill stays within `SKILL_HEAD_ROOM`.
---
Resolved: plan `261127-2243-plan-fusion-13-6-1-the-four-medium-findings-of-the-closing-review.md` steps 2 and 4. Step 2: `skills/campaign/SKILL.md` ``## Step 6: `open`, `pause`, `resume`, `move`, `reassign`, `end` `` (part `catalog/profiles/skill-campaign/parts/07-claude.md`) defines the commit route once: the held commit by pathspec, a non-zero exit reported as written and not committed with `sync` not run, then `sync`, where only `state=ok` with a `pushed=` line carrying the message's subject means pushed and every other page is reported as committed here and not pushed, quoting `state=` and any stderr; the next-commit sentence follows a push only. ``## Step 8: `answer` `` (part `08-claude.md`) commits the pair by that route and says "within about 5 minutes" only on its push. Step 4: `docs/campaign.md` `## Questions go to the steering session` says the answer is pushed with `sync`, that a waiting peer reads it within about 5 minutes once that push has landed, and that a push that did not land is reported to the user with the answer committed in the steering checkout and unpushed; `## What travels` says the same of a steering act, and that the route commits by its paths alone, leaving what the user staged.
