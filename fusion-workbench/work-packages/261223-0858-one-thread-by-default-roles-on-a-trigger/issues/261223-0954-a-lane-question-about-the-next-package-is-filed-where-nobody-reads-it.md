A lane's question about its next package is filed where nobody reads it
---
High. After a package is finished, the campaign file sends "may I take <package>?" to "the held package". There is none then, so the question lands in a store the campaign helper does not read, and the lane waits for good.
---
**Filed by:** reviewer, Kai Stalmann <ks@qantr.com>

`rules/orchestrator-campaign.md` `## What comes next in a lane`: "an ordinary package: file the question ... as below". Below, `## Questions`: "File each question as an open decision in the held package". At that moment the held package is finished; after the `fusion-paths` rerun `$OUT_DECISION` is `shared/decisions`.

The old prompt said where: "file \"may I take `<next>`?\" in `<next>`'s container" (`git show 2d41b0be:agents/orchestrator.md`, `### Step 4`, 5a). That clause was lost.

The helper reads open decisions only in packages with status `claimed` and in the lane's `next` (`hooks/lib/campaign.ts` `holderOf`, `questionsOf`; `hooks/lib/campaign-sync.ts` `laneViewOf`). A question in `shared/decisions` or in the finished package gives no `question=` row: the steering overview never shows it, `fusion-campaign answer` refuses it as `question-unknown`, and the peer's watch never wakes. Read from the code, not run against a live campaign.

Direction: restore "in `<next>`'s container", and give that path in full, because no printed value names it.

**Shown fixed by:** following the file for an ordinary `next=` yields a `question=` row in `sync --read` and in the overview.

---
Resolved: the question is filed in the next package's own container; campaign-sync.test.ts shows sync --read returning it
