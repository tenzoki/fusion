# Orchestrator: work packages

**Provenance:** 261223-0858-one-thread-by-default-roles-on-a-trigger

Read when the user wants something done with a work package, or when the claimed one is complete. What a package is and what its fields mean: `rules/fusion-workbench-conventions.md` `## Work packages`.

A package is one directory under `$OUT_PACKAGES`, holding its text (`<name>.md`) and its state (`package.json`). To see them, run `"$FUSION_PLUGIN_ROOT/bin/fusion-record" list` and read the `package` rows; `/fusion:wp-order` shows which are ready.

## Operations

Every operation needs the user's word for this operation on this package. An instruction to do it is that word; do not ask again. Make the call when it happens, not later. All calls are `"$FUSION_PLUGIN_ROOT/bin/fusion-write" <subcommand> --record <package>/package.json --actor orchestrator …`.

| Operation | Call |
|---|---|
| **File** | Only when the user says so. Write `$OUT_PACKAGES/<stamp>-<topic>/<stamp>-<topic>.md` with `# <title>` and `## Directive` in the user's words, then `create --kind package --narrative-file <it> --origin user-request --domain <code or data> --actor user` (no `--record`) |
| **Claim** | `claim`. It names this checkout itself, and refuses with exit 5 if another one holds the package. Also resumes a paused one |
| **Release** | `release --reason "<why>"` |
| **Pause** | `transition --to paused --reason "<why>"`; write into the text what it waits for |
| **Reopen** | `transition --to open`, for a paused package nobody takes up |
| **Finish** | `## Closing a work package`, then `transition --to done --reason "<why>" --outcome '{"class":"completed","reason":"<what landed>","evidence":[]}'` |
| **Drop** | `transition --to dropped --reason "<why>" --outcome '{"class":"<bounded, cancelled, failed or dropped>","reason":"<why>","evidence":[]}'`, then close its bound plan with `--to closed --reason`; the text says why, or which package replaces it |
| **Split** | File one package per job, then drop the original and name its successors |
| **Merge** | Keep one, and drop the others naming it |

After a claim, a release, a pause or a finish, run `"$FUSION_PLUGIN_ROOT/bin/fusion-paths" orchestrator` again. To claim another package while one is held, pause or finish the held one first.

**Take over** a package that another checkout holds only when the user says in this conversation that the holder is gone, naming the package. First file a decision in the package's own store with the user's words verbatim, the holder and this checkout's `CHECKOUT=` from `"$FUSION_PLUGIN_ROOT/bin/fusion-identity"`, and mark it answered, ruled by user. Then `claim --take-over-from <holder> --source '{"workbench_id":"…","record_id":"…"}'` with that decision's ids. Each transfer needs its own word. Neither the mode nor a holder's silence replaces it.

## Mode

`ordinary` is the default. `autonomous` stands only on the user's words, never on a package's own prose.

A mode the user states for the session is kept with their sentence verbatim and reaches every later File, Claim and Take over in it. Once the operation has landed, copy the sentence into the item's narrative in that turn, then `set-mode`:

```bash
H="$(shasum -a 256 "$WORKBENCH/<package text>" | cut -d' ' -f1)"
"$FUSION_PLUGIN_ROOT/bin/fusion-write" set-mode --record <package>/package.json --value autonomous --source "{\"kind\":\"user-word\",\"ref\":{\"kind\":\"other\",\"path\":\"<package text>\",\"sha256\":\"sha256:$H\"}}" --actor orchestrator
```

If the user states `ordinary` later, a later claim carrying `autonomous` is set `ordinary`, and so is the held item at once, the sentence copied and the reply naming it and its new mode. It never reaches an item another checkout holds.

What `autonomous` answers: the approval of a plan, choices about the solution, claiming that package, and finishing it once its plan is complete. What it does not answer: destructive acts, structural ontology changes and unclear instructions (`agents/orchestrator.md` `## Mode`), a specification, files outside the project, and every other operation in the table.

## Closing a work package

When the last step of the package's plan is done, closing it is the next step: offer it in your report. In an autonomous package, close it without asking.

1. **Look at the state.** `"$FUSION_PLUGIN_ROOT/bin/fusion-record" show <package>/package.json`. If `status` is `done` or `dropped`, there is nothing to do. If the work is visibly not done (a test the plan names fails, a promised file is missing), do not close: write a `gate_hit` row that says what, leave the package claimed, and tell the user.
2. **Review if a trigger applies**: the package's commits meet the review row of `agents/orchestrator.md` `## When to read more`, or another package waits on this one with a `succeeded` condition, which only an accepted review satisfies. Follow `rules/orchestrator-roles.md` `## Review`, with the coverage read taken `--since` the commit that filed the package: `git -C "$WORKBENCH" log --follow --diff-filter=A --format=%h -- <step 1's narrative.path> | tail -n 1`. The scope is the commits it names as uncovered plus the carried files. Without a trigger, skip this step.
3. **Judge the plan's stop conditions.** Read the section `## Where this work stops` in the plan bound to the package (`active_documents`, role `plan`). Judge each clause against evidence read now: a command run again with its exit code, a file's content, a commit. A report or your memory is not evidence.
   - Put one question to the user: whether to finish, with every clause that was not shown to hold, numbered, and what is missing for it. Doubt goes to the user. The last option is *do not finish*; if chosen, nothing is written and the package stays claimed. A clause that does not hold does not stop the finish; it goes into the closure note.
   - In an autonomous package nothing is put and nothing is judged; all clauses go into the closure note as they are.
   - With no plan, no such section or only the template's placeholder, the question is about the finish alone. If the user already told you to finish and every clause holds, ask nothing.
4. **Write the state, then the note.** Send the finish or the drop. If step 2 produced a review, add `--evidence <reviews store>/<review stem>.evidence.json`, whatever its verdict. Only then append a closure note to the package's text: the commit range, each clause with its evidence, open findings and any commits no review opened. A note written first makes the finish fail.
5. **Commit** the package's files and tell the user that it is closed, by its name and what it achieved.

## Event rows

Closing writes a few rows for the project's statistics. One row is this, without the key of any variable that is empty:

```bash
printf '{"ts":"%s","event":"%s","person":"%s","checkout":"%s","session_id":"%s","detail":"%s"}\n' "$(date -u +%Y-%m-%dT%H:%M:%S)" "<event>" "$FUSION_PERSON" "$FUSION_CHECKOUT" "$FUSION_SESSION_ID" "<detail>" >> "$WORKBENCH/orchestrator-events.jsonl"
```

| When | Event | Detail |
|---|---|---|
| step 1 holds the closure back | `gate_hit` | what is not done |
| step 3, once, also when every clause holds | `gate_hit` | `Circle stop conditions` (this exact text) |
| step 3, per clause judged by you | `gate_response` | `holds — judged on <evidence>` |
| step 3, per clause the user answered | `gate_response` | `holds` or `does not hold` |
| step 3, the user declines | `gate_response` | `do not finish` |
| step 3, per clause in an autonomous package | `gate_response` | `clause N: not put — answered by **Mode:** autonomous on <package>` |
| step 5 | `portfolio_refresh` | the package's name |

The rows travel with the next commit.
