The record-path resolver carries a third, unpinned copy of the control-file grammar, and does not resolve an evidence record's report
---
`hooks/lib/record-path.ts` declares its own `CONTROL` regex, copied from `$defs/record_selector` in `codec/schemas/protocol.schema.json`, and hand-codes the narrative-to-control mapping. The hooks already own that grammar in `hooks/lib/stores.ts` (`PACKAGE_CONTROL`, `RECORD_CONTROL_SUFFIX`, `EVIDENCE_SUFFIX`, `CAMPAIGN_RECORD`, `isControlFile`, `narrativeOf`). `hooks/lib/__tests__/fusion-stores.test.ts` pins `isControlFile` against the codec's predicate, after issue `261109-0814-the-control-file-predicate-test-no-longer-sees-what-the-codec-admits.md`. Nothing pins the new copy. A further control kind added to the codec, or a suffix changed, would leave `controlPathOf` answering differently with every test green.

The hand-coded mapping also covers two of the three pairs `narrativeOf` knows. An evidence record pairs with the report it records (`<stem>[.<n>].evidence.json` ↔ `<stem>.md`). Given that report, the resolver looks only for `<stem>.record.json` or `package.json` and refuses. Measured: `./bin/fusion-record show 261028-0810-reviewer-closing-review-of-prior-handover-f-13-4-1-and-request-77.md` exits 2, "has no control file beside it", although `…request-77.evidence.json` stands beside it. `bin/fusion-write`'s header says each path flag, `--evidence` included, "also takes a narrative path".

Scope: `bin/fusion-record show`, `bin/fusion-write --evidence` and `--record` on an evidence record.
---
**Filed by:** reviewer, Kai Stalmann <ks@qantr.com>
**Cross-references:** `261214-2148-plan-pilot-defects-codec-interface-first.md` step 1; `hooks/lib/record-path.ts` `CONTROL`; `hooks/lib/stores.ts` `isControlFile`, `narrativeOf`

**Fix direction:** build `controlPathOf` on `stores.ts`. Test control shape with `isControlFile(basename) || basename === CAMPAIGN_RECORD`. Map a narrative to its partner as the inverse of `narrativeOf`: `.record.json`, the container's `package.json`, or the report's evidence record. When more than one `.evidence.json` exists (a correction counter), refuse and name them, as the basename branch already does. Then the resolver has no regex of its own to pin.

**Acceptance:** (a) `record-path.ts` declares no control-file regex or suffix literal of its own (a grep test, or the `fusion-stores.test.ts` pin extended to it); (b) `show <review>.md` with one `.evidence.json` beside it answers that evidence record; with `<stem>.evidence.json` and `<stem>.2.evidence.json` both present, it exits 2 naming both. Both fail at `bf5bf302`.

**Resolved:** fixed in `2aeb3089` (code-implementer, verified by the orchestrator: catalog, codec and hooks suites exit 0).
