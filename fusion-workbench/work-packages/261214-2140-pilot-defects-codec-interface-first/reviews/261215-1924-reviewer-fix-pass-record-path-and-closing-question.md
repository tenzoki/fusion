# Fix-pass review: record-path containment and pairing, the closing question's decline (pre-release)

**Filed by:** reviewer, Kai Stalmann <ks@qantr.com>
**Reviewed-range:** `25abff95..62357266`
**Not-opened:** none
**Cross-references:** `261215-0005-reviewer-closing-review-pilot-defects-codec-interface-first.md`; issues `261214-2359-record-path-decides-workbench-containment-lexically.md`, `261214-2359-record-path-copies-the-pair-grammar-and-misses-the-evidence-pair.md`, `261214-2359-the-one-closing-question-has-no-way-to-decline-the-finish.md`

The two code commits are `2aeb3089` and `62357266`; `c6a90863` is event rows. The compiled `hooks/dist/` was read as a diff, and `node scripts/build.mjs` in `hooks/` left the tree clean, so the committed dist equals the source. The three issue `.record.json` files move `open` to `in_progress` only, and the event log adds rows only.

## Summary

Both commits meet their issues' acceptance, and neither adds a defect that needs an issue. The resolver now decides containment on physical paths in every branch and pairs a narrative through `stores.ts`, and the evidence pair resolves. The closing question gets a *do not finish* option and a rule for a failing clause. The three cuts in `48b-neutral.md` removed only rationale whose instruction still stands. Four Low observations follow. No issue was filed.

## Totals

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 4 |

## Verification run

- `hooks`: `fusion-stores.test.ts`, `closure-after-complete-plan-pin.test.ts`, `surface-growth-bound.test.ts`, `rules-emission-golden.test.ts`: 40 tests pass.
- `codec`: `round-trip-cli.test.ts`: 35 tests pass, the three new resolver cases among them.
- `catalog`: `vitest run`: 309 tests pass (`tsc --noEmit` not run).
- Live probes on this checkout:
  - the issue's `/projects/...` plan path now answers `ok:true` at its `.record.json`;
  - `show ../../etc/package.json` gives exit 2, `lies outside the workbench`, with nothing on stdout;
  - this package's closing review `.md` answers its `.evidence.json`;
  - the container narrative answers `package.json`;
  - an absolute alias path whose directory does not exist yet reaches the codec as `shared/issues/no-such-dir/nonexistent.record.json` (`record-not-found`), so the deepest-existing-ancestor walk works.

## Record-path containment (`261214-2359-record-path-decides-workbench-containment-lexically.md`)

**Acceptance met.** `hooks/lib/record-path.ts:47-58` `physical()` resolves the deepest existing ancestor with `realpathSync` and appends the missing tail. `controlPathOf` (`:85-111`) resolves `wb` once. All three branches produce `rel: string | null`, and one check at `:103` refuses every `null` with exit 2. `inside()` (`:61-64`) now tests `..` followed by `sep` rather than a bare `..` prefix, so a child named `..foo` is no longer refused. The new tests at `codec/src/__tests__/round-trip-cli.test.ts:299-318` cover cases (a) and (b) as the issue states them.

**Not-yet-existing paths.** A dangling symlink inside the workbench resolves, through its parent, to an inside path. That is harmless: the codec writes by `renameSync` (`codec/src/store.ts:676`, `:862`), which replaces a link rather than following it, and it runs its own `realpathSync` containment (`store.ts:261`).

**Low 1, a misleading refusal message.** Take a relative argument with `..` that is meant relative to `cwd` and does not exist on disk. `fromWorkbench` is `null`, and because `fromCwd` does not exist, `rel` falls back to `fromWorkbench` (`:93`). The message then says the path "lies outside the workbench", although it does not. Measured from `fusion-workbench/shared/issues`: `fusion-record show ../plans/nonexistent.record.json` prints `… lies outside the workbench …`. Before the fix the same call reached the codec as `schema-invalid`. The outcome is unchanged (refused), and every path flag of `bin/fusion-write` names an existing record (`bin/fusion-write:11`), so only the wording is wrong. Possible fix: when `fromCwd` is non-null, refuse with "not found" rather than "outside".

## Record-path pairing (`261214-2359-record-path-copies-the-pair-grammar-and-misses-the-evidence-pair.md`)

**Acceptance met.** The `CONTROL` regex is gone. Control shape is now `isControlFile(name) || name === CAMPAIGN_RECORD` (`record-path.ts:105`). `partners()` (`:74-83`) is the exact inverse of `narrativeOf` (`hooks/lib/stores.ts:176-184`), filtered by `isControlFile`, over the narrative's directory. It covers `.record.json`, `package.json` and `<stem>[.<n>].evidence.json`. One candidate resolves, several are refused naming each (`:107-111`). The pin at `hooks/lib/__tests__/fusion-stores.test.ts:78-87` strips comments, fails on any code line that contains `json`, asserts the import from `./stores.js`, and carries a sensitivity probe.

**A container narrative with both `package.json` and `<name>.record.json`.** Both pair with `<name>/<name>.md`, so the resolver now refuses and names both. Before the fix the `.record.json` won silently. The refusal is consistent with the header's "never picks among candidates". A scan of `fusion-workbench/work-packages/*/` found no container that carries both today.

**Low 2, the pin's reach.** The pin catches a regression only if it writes `json` on the line, for example a split literal `".record" + ".js" + "on"` would pass. That is acceptable for a grep pin and needs no action. It is noted so nobody reads the pin as more than it is.

## The closing question (`261214-2359-the-one-closing-question-has-no-way-to-decline-the-finish.md`)

**Acceptance met.** `agents/orchestrator.md:445` (rendered from `catalog/profiles/orchestrator/parts/48b-neutral.md:4`) names the option (*do not finish*), what it does (no status write, the item stays claimed, one `gate_response` reading `do not finish`), and what a failing clause does (the Finish goes ahead, the clause goes into the closure note). The `gate_response` row at `orchestrator.md:577` (`58-neutral.md:21`) adds `or do not finish`. The `Circle stop conditions` string and the `holds`/`does not hold` strings are byte-identical. The pin asserts both new sentences (`closure-after-complete-plan-pin.test.ts:22-23`). Only `surface-growth.golden` moved (+87 bytes on `orchestrator.md`). That golden records movement and is not a baseline (`README-hooks.md` `### Growth bounds on the shipped text`), and `dispatch-path.baseline` is untouched.

**The three cuts in `48b-neutral.md`.**
1. ", and a closure reporting them as one tells the user nothing" (step 3, first paragraph). This is rationale. The instruction "say which of the three it was" stays.
2. " — the log is the measurement's corpus, and a renamed string splits it in two" (second paragraph). This is rationale, already carried by the sentence before it ("both halves of that measurement are then a `grep` over `orchestrator-events.jsonl`, which is append-only"). The bold prohibition stays.
3. "Carry any clause the user says does not hold into the closure note, so the gap outlives the chat." The new sentence in the first paragraph carries the instruction ("the clause goes into the closure note"). Only "so the gap outlives the chat" is lost.

None of the three removed an instruction. A grep for `does not hold`, `Circle stop conditions` and `do not finish` outside the three edited files finds no other shipped surface that restates the gate, so nothing drifted.

**Low 3, the event count when the user both marks clauses and declines.** The question is multi-select. A user can mark clause 2 as not holding and also choose *do not finish*. Step 3 says "the log carries one `gate_response` reading `do not finish`". The next paragraph still requires "one `gate_response` per clause … from the one answer". The text does not say whether the per-clause rows are also written on a decline. That matters only for the measurement `260817-1613_*_does-a-plan-stated-precondition-get-any-mechanism-or-is-it-read-by-a-human-or-not-at-all.md` reserves, which greps those rows. The likely reading is both: per-clause rows plus one `do not finish`. A half-sentence ("beside the per-clause rows") would settle it at the next edit of the part. It is not filed, because the reading that keeps the corpus whole is the obvious one.

**Low 4, who ruled on the failing-clause effect.** The issue's fix direction left one choice to the user: does a failing clause stop the Finish, or does the Finish proceed? The resolution note says the orchestrator ruled that the Finish proceeds, "under the autonomous mandate". The shipped text is low-risk either way, because the same question now offers *do not finish* and the user keeps the decline. Still, it is a shipped behaviour rule that no user ruling chose. The user may want to confirm it before the tag. That is a question for the user, not a defect, so no decision record was filed.

## Cross-cutting observations

Both fixes close their gaps by delegating rather than restating. The resolver delegates to `stores.ts`. The prompt folds its old consequence sentence into the new rule instead of keeping both. The one remaining duplication of the pair grammar is `stores.ts` against the codec, and `fusion-stores.test.ts` already pins it.

## Recommended sequencing

Nothing in this range blocks the release. Low 4 is a confirmation for the user before tagging. Lows 1 and 3 fit the next edit of `record-path.ts` and `48b-neutral.md`, respectively. Low 2 needs no action.
