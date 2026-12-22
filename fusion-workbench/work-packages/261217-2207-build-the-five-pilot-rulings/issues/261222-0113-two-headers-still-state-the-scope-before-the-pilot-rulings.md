Two headers still state the scope before the pilot rulings
---
Two headings or header sentences that steps 1 and 4 of `261217-2212-plan-build-the-five-pilot-rulings.md` touched around still state the earlier scope.
---
**Filed by:** reviewer, Kai Stalmann <ks@qantr.com>

1. `hooks/lib/guard-state-file.ts` header, the paragraph "It happened a second time": "Two modules use it today — `review-coverage.ts` and `staging-drift.ts`." At `adb1a792` five files call `loadGuardState`: `citation-form.ts`, `review-coverage.ts`, `staging-drift.ts`, `temp-paths.ts` (new in `22eb3fc8`) and the seam itself. Commit `22eb3fc8` added `temp-mentions.json` to the list of routed files in the same header and left this count. The count was already wrong for `citation-form.ts` before the range.
2. `skills/check/SKILL.md` heading `## gitignore — a tracked workbench against the four-class partition` (source `catalog/profiles/skill-check/parts/34-neutral.md`). Since `b633ba18` the selector runs in any git work tree and writes class L lines where the workbench is untracked. The selector table row was updated ("class L is ignored; a tracked workbench's …"); the heading was not. `codec/src/__tests__/install.test.ts` finds the block by the prefix `## gitignore —`, so the text after the dash can change without breaking that lookup.

Acceptance: the guard-state header names the modules that call the seam, or drops the count. The selector heading names both halves, for example "class L ignored; a tracked workbench against the four-class partition", re-rendered, with the goldens regenerated. `cd hooks && npm test` and `cd codec && npm test` exit 0.

Resolved: 2026-12-22 by code-implementer. The `hooks/lib/guard-state-file.ts` header names the four modules that call the seam (`citation-form.ts`, `review-coverage.ts`, `staging-drift.ts`, `temp-paths.ts`). The selector heading reads `## gitignore — class L ignored; a tracked workbench against the four-class partition` (part `catalog/profiles/skill-check/parts/34-neutral.md`, re-rendered), and `hooks/lib/__tests__/fixtures/surface-growth.golden` is regenerated. Uncommitted.
