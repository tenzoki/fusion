# Closing review: the six low findings left open by 13.6.1

**Filed by:** reviewer, Kai Stalmann <ks@qantr.com>
**Reviewed-range:** `62357266..b0832995`
**Not-opened:** none
**Cross-references:** `261203-1130-the-six-low-findings-left-open-by-13-6-1.md`; `261215-1924-reviewer-fix-pass-record-path-and-closing-question.md`; issue `261216-2235-the-unchanged-branch-forbids-saying-that-an-earlier-act-is-still-unpushed.md`

The event-log commits were read by file list and line count only (40 rows added, none removed). `hooks/dist/` was not read line by line: a rebuild in a clone at `b0832995` left the tree clean, so it equals the source.

## Summary

All six issues meet their acceptance on disk. The shortened prompt passages lost rationale and wording, no rule, condition or citation. One new Low: the sentence added for an unchanged write forbids a statement that can be true. The fixes are not yet in a release; tag `v13.6.2` stands at `d1b419d4`, before all three fix commits.

## Totals

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 1 |

## The six acceptances

| Issue | Met | Evidence |
|---|---|---|
| `261203-1131-the-outage-file-goes-stale-within-one-watch-when-the-interval-is-at-most-the-remote-timeout.md` | yes | `hooks/lib/campaign-watch.ts:286`: fresh while younger than `2 * (intervalMs + timeoutMs)`. Both headers say so. The test runs `--interval 1` against a 3 s bound and sees one `failed=`, then 8 s of silence. |
| `261203-1131-the-report-mode-fetch-passes-gits-stderr-on-every-failed-delta-and-its-timeout-has-no-test.md` | yes | `fetchRef` in `hooks/lib/campaign.ts` pipes stderr only with a bound; `reportLoop` warns only beside `failed=`. One test sees the stderr in the first watch and not in the second; another hangs the fetch behind an answered `ls-remote`. |
| `261203-1131-campaign-watch-copies-the-overviews-question-row-format-instead-of-sharing-it.md` | yes | `steeringLines` is the one formatter, `withSince` takes `Steering`, the cast is gone. Row order and the `since-unknown` note are unchanged. |
| `261203-1131-the-campaign-commit-route-names-two-path-sources-and-checks-only-the-apostrophe.md` | yes | `skills/campaign/SKILL.md:137` names all three path sources. Paths are arguments of `bash -c`, here and in `agents/orchestrator.md:295`. |
| `261203-1131-a-steering-write-of-unchanged-bytes-is-reported-as-written-and-not-committed.md` | yes | Same line: `git diff --cached --quiet` prints `unchanged`, exits 0 and goes on to `sync`. See Low 1 for the wording after it. |
| `261203-1131-the-watchs-last-case-quotes-a-stderr-a-kill-from-outside-does-not-write.md` | yes | Both case lists read "its stderr, or its notice's exit where there is none". The `bin/fusion-campaign` header names 129, 130 and 143 and no longer ties exit 1 to start-up. |

## Findings

### Low 1: `unchanged` forbids a statement that can be true

`skills/campaign/SKILL.md:137`: "say that nothing needed committing and what `state=` says, never that the act is unpushed". When the user repeats an act whose push was rejected, the write is unchanged, the earlier commit is still local, and `sync` can be rejected again. The act is then unpushed and the text forbids saying so. Filed as `261216-2235-the-unchanged-branch-forbids-saying-that-an-earlier-act-is-still-unpushed.md`.

## The shortened passages

Every removed passage was compared with its replacement.

- **Orchestrator Step 4 and session end.** "That race is what the lock exists for" went; the pointer to `rules/commit-lock.md` stays. `-F` now takes the `~` form, which matches the command template; the old text asked for an absolute path there and contradicted it.
- **Campaign Steps 6 to 9.** "and stop" became "Else run … `sync`", the same branch. "None is picked for them" went; "No answer is filed without the user's choice" covers it. The plain names of the four closing conditions went; the four flags that follow carry the same names.
- **`skills/commit` and `skills/cleanup`.** Only explanatory clauses went. Both citations of `rules/commit-lock.md` stand, and the heredoc rule is intact.

Each edited catalog part matches its rendered file: the catalog suite passes. The three skill files and the orchestrator prompt keep their exact byte size.

## Verification run

- Clone at `b0832995`: catalog `npm test` 309 passed; hooks `npm test` 1314 passed, 14 skipped, exit 0; hooks build leaves the tree clean.
- The three command forms ran through the real `bin/fusion-commit-lock` in a scratch repository whose path holds a space, `$`, backticks, `"` and `\`. The campaign route printed `unchanged` with exit 0 and wrote no event row; it committed a changed file together with two new ones and left another staged file staged; a missing path gave exit 128 and a failing hook exit 1, each with a stderr. The orchestrator and commit forms committed their paths. The cleanup form is the same string as the commit form. For the orchestrator form the message path was spelled absolute, not with `~`.
- The release commit's pins and help text agree with version 13.6.2 and its tag.

## Observations, not filed

- **A held stderr pipe.** `fetchRef` now waits for the pipe to close. A synthetic child that exits 0 while a background process keeps stderr open returns only at the timeout, still with status 0, so the result is right and late by up to 60 s. On a failed fetch the added line would then wrongly say it did not finish. No git transport was seen doing this.
- **Missing `Resolved:` notes.** The three issues closed with `04cd43fe` carry no `Resolved:` line, which `rules/fusion-workbench-conventions.md` `### Issue files` asks of the executor. The other three have one.
- **The package's own condition.** Its directive asks that the fix ship in a release, so the item is complete only with the next one.

## Recommended sequencing

Nothing blocks a release. Low 1 fits the next edit of part 07; the three notes can be added when the package closes.
