The sync merge skip is not named where the orchestrator and the docs read sync
---
Commit `3be0a006` made `bin/fusion-campaign sync` skip the rebase when `<upstream>..HEAD` holds a merge and print `note=rebase-skipped-merge<TAB><hash>`. With the upstream moved, the result is `state=rejected`, exit 11. The texts that tell a reader what sync does still describe the earlier behaviour.
---
**Filed by:** reviewer, Kai Stalmann <ks@qantr.com>

Evidence, at `adb1a792`:

- `agents/orchestrator.md` `### Step 4 — commit`, sub-step 5a: `state=rejected` is handled as "report git's words to the user, who resolves it". Git's words for this case are a non-fast-forward refusal, which does not say that fusion withheld the rebase because of a merge. The sub-step reads no `note=` row. It also lists `rejected` among "the four cases a later cycle can still rebase". With a merge in the range no later cycle rebases: every cycle is rejected until the user integrates the upstream by hand.
- `docs/campaign.md` line 13: sync "settles that log, rebases, pushes", with no exception.
- `README-hooks.md`, the `lib/campaign-sync.ts` row: names the deferral as the one case that skips the rebase, not the merge case.
- The authoritative headers are correct: `bin/fusion-campaign` steps 6 and the `sync` output section, and `hooks/lib/campaign-sync.ts`.

Scope: the orchestrator prompt is on the orchestrator dispatch path, whose head-room the plan measured at 25 bytes. A fix there needs a cut in the same prompt.

Acceptance: sub-step 5a says that a `note=rebase-skipped-merge` row means the range holds a merge, which sync never rebases, and that on `state=rejected` the user integrates the upstream (for example a merge of it). The "can still rebase" list no longer claims a later cycle rebases that case. `docs/campaign.md` and the README row name the merge skip beside the deferral.

Resolved: 2026-12-22 by code-implementer. Sub-step 5a (`catalog/profiles/orchestrator/parts/37-claude.md`, rendered into `agents/orchestrator.md`) now reads a `note=rebase-skipped-merge` row: the range holds a merge, which sync never rebases, and on `rejected` the user integrates the upstream; the "can still rebase" list names `rejected` with no merge note only, and the closing sentence lets git's hash stand after a merge note. Paid for by two cuts in part 07 (the monitor-copy paragraph and the child-runs bullet), so the orchestrator dispatch path went from 222 580 to 222 578 bytes against its baseline of 222 589. `docs/campaign.md` and the `lib/campaign-sync.ts` and `bin/fusion-campaign` rows of `README-hooks.md` name the merge skip beside the deferral. Uncommitted.
