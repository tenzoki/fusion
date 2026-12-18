/**
 * Staging drift — the measurement behind issue `260811-0114_*_the-queue-rebuild-and-its-history-file-never-entered-a-commit-and-survive-only-in-the-working-tree.md`.
 *
 * ## The defect this answers
 *
 * The 17:23 queue rebuild of session `260810-1646-orchestrator-session.md` — the root-anchored
 * `tasklist.md` of the day, 2128 lines, 1409 insertions against the committed
 * copy — and its companion history file
 * `260810-1723-tasklist-update.md` never entered a commit. The
 * queue the whole session worked from survived only in the working tree, for
 * eighteen commits, and nothing would have noticed if an ordinary
 * `git checkout -- fusion-workbench/` had taken it. A third file,
 * `.commit-msg-tmp`, sat at the workbench root holding the last commit's
 * message, because the message was written there instead of under `/tmp`.
 *
 * Both files of that worked case have since lost their writer. The persisted
 * `tasklist.md` and the whole apparatus that read it left the plugin on
 * 2026-08-15; the history entry beside it stopped being written when
 * `rules/fusion-workbench-conventions.md` `## Session history` closed the
 * history store to writes — no agent writes a session log, and there is no
 * `$OUT_HISTORY` key to write one with. What was kept is the corpus, so
 * `history` is still a store in `STORES` below and a file already sitting in
 * one of those directories is still a `record` here. None of that touches the
 * defect. What this module answers is the **class** — an authored workbench
 * file that no staging list names — and the class outlived both of the files
 * it was first found on.
 *
 * ## Why the staging rule did not catch it, and what that implies
 *
 * `agents/orchestrator.md` `### Step 4 — commit`, item 4, installs a **shape**:
 * every path passed to `git add` is one you wrote out yourself — no `-A`, no
 * `-u`, no directory argument, no glob. That shape was installed after the opposite
 * defect (a `git add -u` over a directory staged three deletions whose renamed
 * successors were untracked, `f38f37d`), and it is right: it makes over-staging
 * impossible.
 *
 * It also makes under-staging **invisible**. A file nobody names is a file
 * nobody commits, and the queue rebuild ran forty-three minutes before the
 * range's first commit, so no task's staging list had a reason to name it. The
 * fix therefore cannot be a broader `git add` — loosening the shape is
 * explicitly excluded by the issue's own acceptance. It has to be a
 * measurement of the result, which is the move the guard already made when it
 * stopped predicting writes from a command's text and started fingerprinting
 * paths (`260807-0923-guard-misst-statt-orakelt`).
 *
 * ## The trigger is HEAD, and it is measured rather than predicted
 *
 * This does not fire on every tool call, and it does not read a `Bash`
 * command's text to notice a commit. Both would be wrong, and for reasons this
 * codebase has already paid for:
 *
 *   - **Every tool call would cry wolf.** An unstaged record *while the work
 *     is still in flight* is the normal and correct state: a code-implementer writes an
 *     issue file, and the commit that carries it stages it minutes later. A
 *     check that fires on its commonest path is one its reader learns to
 *     ignore (issue `260810-0710_*_the-drift-checks-last-line-makes-the-whole-block-exit-non-zero-when-no-circle-is-active.md`, and
 *     `lib/review-coverage.ts` deciding the same question the same way).
 *   - **Reading the command would be the classifier again.** Deciding from a
 *     shell string whether it will move HEAD is the undecidable question the
 *     write-path classifier answered until v6.0.0; the git branch-switch policy
 *     that also asked it was deleted outright on 260809 after 24 consecutive
 *     false blocks. Nothing about a `Bash` command is read here.
 *
 * So the trigger is: **HEAD is not where it was on the previous tool call.**
 * That is a fact about the repository, read with one `git rev-parse`, and it is
 * true exactly once per commit — which is the moment a record left out of the
 * staging list becomes a record that missed its commit. `headMoved` below is
 * the whole of it.
 *
 * ## Classification, and why silence is never the answer
 *
 * `git status --porcelain` over the workbench reports everything, including
 * surfaces that are in flight by construction: `orchestrator-events.jsonl` is
 * appended to by every event emission, the session's own history file is
 * written all session long, `.guard-state/` moves on every guarded tool call.
 * Reporting those as faults would be the wolf-crying this module exists to
 * avoid. Dropping them would be the silence it exists to end.
 *
 * So every entry is classified and every entry is printed, with the reason:
 *
 *   - `commit-message` — a file whose name says it holds a commit message AND
 *     that no artefact store owns. A fault of its own kind: item 3 of
 *     `agents/orchestrator.md` `### Step 4 — commit` prescribes
 *     `~/.fusion-tmp/<checkout-id>/fusion-commit-msg-<session-id>-<task-id>.txt`
 *     because that directory is outside every git tree and the workbench is the
 *     tree git status reports on, and `.commit-msg-tmp` is what improvising
 *     instead leaves behind. The session half is a separate defect's answer
 *     (`260905-2213_*_two-concurrent-sessions-share-one-tmp-commit-message-path-so-one-can-commit-the-others-message.md`)
 *     and does not reach this classifier, which reads workbench-internal names
 *     only. The store scoping is not a detail — without it the class
 *     also claimed every authored record whose topic slug says "commit
 *     message", and told the model to delete it (issue `260811-1141_*_any-workbench-file-whose-name-contains-commit-message-is-classified-as-a-commit-message-and-the-model-is-told-to-delete-it.md`).
 *   - `record` — an authored artefact: a work package's own record
 *     (`work-packages/<item>/<item>.md`), a legacy Circle's `*_circle.md` (a
 *     terminal record `/fusion:migrate` never touches, so a converted workbench
 *     can still hold one), or anything under an artefact store. These are what
 *     a staging list is supposed to name.
 *     On a JSON-controlled workbench a control file (`package.json`,
 *     `*.record.json`, `*.evidence.json`) is a `record` wherever its narrative
 *     is one, and the unstaged half of a pair whose other half is staged
 *     carries the fault code `pair-split` (`markSplitPairs`). Both are read
 *     from paths; no control file is opened. A migration's own directory,
 *     `archive/migrations/<id>/`, is `record` as one subtree (`MIGRATIONS_PREFIX`).
 *     A campaign's `campaigns/<campaign_id>/campaign.json` is a `record` by its
 *     place and name: it has no narrative, so the pair rule never reaches it.
 *   - `in-flight` — the live-state surfaces `rules/workbench-tracking.md`
 *     groups as "do not track it", plus the tracked-but-machine-written classes
 *     R2 and R3 (the JSON manifest and the codec's journal among them), plus
 *     the session's own history file. Never a fault.
 *   - `unclassified` — everything else under the workbench. Named, with the
 *     statement that it is **not** a record store and that nothing is claimed
 *     about it. The worked case is `stilwerk/`, the four voice profiles
 *     `/fusion:setup` copies in: hand-edited project configuration that must
 *     appear in a complete reading and must not raise an alarm.
 *
 *     The example used to be `shared/backlogs/`, a user's own note file, and
 *     it stopped being one when the backlog became a declared store — the
 *     class working exactly as intended. The file did not change; its home was
 *     named, `backlog` joined `STORES`, and it is a `record` now. An
 *     unclassified entry is a file the layout has not yet decided about, and
 *     the honest thing to do with one is print it and claim nothing.
 *
 * Only `record` and `commit-message` rows that are not fully staged enter the
 * result, the signature, and the sentence handed to the model. The CLI prints
 * all four classes, because the CLI's read is taken on purpose — at a commit
 * and at the session's end — and a deliberate read should be complete.
 *
 * ## What it does NOT do
 *
 * It never stages anything, never commits, never writes a workbench record.
 * The only file it writes is its own throttle record under `.guard-state/`.
 * The one place that stages from its answer is `bin/fusion-commit-lock with`,
 * which adds what `missingHalves` names inside the caller's own commit.
 * That is the same refusal `lib/review-coverage.ts` states and for a stronger
 * reason here: a mechanism that staged files on its own behalf would be a
 * second author of the staging list, and the shape whose whole value is that
 * every path in it was written out by the party that knows why would be gone.
 * This makes an unstaged record impossible not to notice; it cannot commit it.
 *
 * ## Its callers
 *
 *   1. `hooks/tracker.ts` — the PostToolUse hook, on the HEAD-moved trigger.
 *   2. `hooks/staging-drift.ts` → `bin/fusion-staging-drift` — the CLI, read by
 *      `agents/orchestrator.md` `## Staging check` at its two points:
 *      `agents/orchestrator.md` `### Step 4 — commit` item 4, as the staging
 *      list is assembled, and
 *      `agents/orchestrator.md` `## Ending the session`, before the report.
 */
/**
 * The path `agents/orchestrator.md` `### Step 4 — commit` prescribes for a
 * commit message, named here so the sentence this module hands back can quote
 * it rather than describe it.
 *
 * `commit-message-path.test.ts` asserts this constant and
 * `agents/orchestrator.md` still agree, so a prompt that moves the path fails
 * `npm test` instead of leaving the mechanism telling the model to use a path
 * the prompt no longer names.
 */
export declare const PRESCRIBED_MESSAGE_PATH = "~/.fusion-tmp/<checkout-id>/fusion-commit-msg-<session-id>-<task-id>.txt";
/**
 * The live-state surfaces, by exact workbench-relative name. Together with
 * `LIVE_PREFIXES` below, the list is exactly class L, class R2 and class R3 of
 * `rules/workbench-tracking.md` `## The four classes`: every entry those rows
 * name and nothing else, so a retired surface leaves here when it leaves the
 * rule (decision
 * `260920-2228_*_does-the-staging-classifiers-live-state-list-keep-rows-for-retired-surfaces.md`).
 * `staging-drift.test.ts` holds the two directions separately, and neither
 * reaches further than it says: one case reads the class L row alone and
 * probes each token through `classify()`, so a class L entry that reaches the
 * rule without reaching here fails `npm test` (an R2 or R3 entry added to the
 * rule alone does not); the other reads the L, R2 and R3 rows and asserts every
 * `path` and `prefix` below is a token of one of them, so a row that outlives
 * its rule entry fails `npm test`. The two constants are exported for that
 * second case and consumed by nothing else.
 *
 * **Class L**, the entries that stay in the checkout they were written in: the
 * first five files here, `.session-marker` through `monitor`, and the
 * directories in `LIVE_PREFIXES`, the codec's `.json-state/` among them. This repository's own
 * `.gitignore` applies exactly that split, so in a project that follows it they
 * never reach `git status` at all. They are listed anyway because whether the
 * workbench is tracked, and how, is the project's decision — a consumer that
 * tracks `.session-marker` must not be told on every commit that it forgot to
 * stage it.
 *
 * **Class R2 and class R3** are the opposite case and the more interesting one:
 * they are TRACKED by that same split, and they are still not a task's records.
 * `orchestrator-events.jsonl` is the whole of R2, appended to by every event
 * emission. `.fusion-setup`, `.asset-provenance` and `workbench.json` are the
 * whole of R3, all written by `/fusion:setup` — one rule, one class, one reason,
 * so they classify together. Each is in flight for the whole session by
 * construction, so a per-commit report about them would fire every time and mean
 * nothing.
 *
 * `.asset-provenance` was missing here while its class-R3 sibling was named,
 * and fell through to `unclassified` — a machine-written setup artefact printed
 * under the heading that claims nothing about it (issue
 * `260830-1845_*_staging-drift-does-not-name-asset-provenance-as-live-state-while-its-sibling-marker-is.md`).
 */
export declare const LIVE_STATE: {
    path: string;
    why: string;
}[];
/** Live-state directories, by workbench-relative prefix; all class L. */
export declare const LIVE_PREFIXES: {
    prefix: string;
    why: string;
}[];
/**
 * Whether a workbench-relative path's **filename** is commit-message-shaped.
 *
 * This is `COMMIT_MESSAGE` applied to the basename and nothing else — no
 * location test of any kind. It is exported because two callers need the name
 * question and only one of them wants `classify`'s answer to it:
 *
 *   - **`classify`** asks *"is this file on disk a leftover commit message?"*
 *     and answers location-first, so this test runs last, over only what
 *     `LIVE_STATE`, `stashes/`, `MIGRATIONS_PREFIX`, `ROOT_RECORDS` and
 *     `STORES` all declined to claim. Issue `260811-1141_*_any-workbench-file-whose-name-contains-commit-message-is-classified-as-a-commit-message-and-the-model-is-told-to-delete-it.md` is why: unscoped, the class swallowed authored
 *     records whose topic slug says "commit message" and the model was told to
 *     delete them.
 *   - **`commit-message-path.test.ts`** asks *"does a shipped prompt PRESCRIBE
 *     a message file inside the workbench?"* That is a question about an
 *     instruction, not about a file, and a prescription pointing into a store
 *     is precisely the case the location test forgives.
 *
 * That check reached the pattern through `classify` and so inherited the
 * scoping, silently losing the in-a-store case (issue `260811-1410_*_the-commit-message-path-gate-narrowed-with-the-classifier-it-reuses-and-no-longer-catches-a-prescription-inside-a-store.md`). The cheap
 * repair — transcribing the regex into the test — would put two spellings of
 * one concept in the tree, which is the trap `260810-0510_*_two-of-the-queue-ground-lints-negative-controls-re-implement-the-logic-instead-of-calling-it.md` was filed about and
 * the reason the check reached through `classify` to begin with. So the name
 * question becomes its own export instead: **one pattern, and each caller
 * composes the scoping its own question needs.** Nothing here can drift from
 * `classify`, because `classify` calls it.
 *
 * The asymmetry that makes the two scopings both correct, rather than one of
 * them a compromise: a false positive in `classify` told the model to delete an
 * authored record, and a false positive in the check costs a developer one
 * exemption entry at test time. Same predicate, incomparable consequences.
 */
export declare function hasCommitMessageName(rel: string): boolean;
export type EntryClass = "record" | "commit-message" | "in-flight" | "unclassified";
export interface StagingRow {
    /** Workbench-relative path. */
    path: string;
    /** The two-character `git status --porcelain` code, e.g. ` M`, `??`, `R `. */
    code: string;
    klass: EntryClass;
    /** Why it is classified this way. Always present — never left to be inferred. */
    why: string;
    /**
     * True when the working-tree column is clean and the change is entirely in
     * the index. A staged record is on its way into a commit and is not a fault.
     */
    staged: boolean;
    /** `record`/`commit-message` and not fully staged: what a staging list missed. */
    fault: boolean;
    /**
     * The fault code `pair-split`: set on the unstaged half of a control file
     * and its narrative when both are in `git status` and the other half is
     * staged, and naming that other half. The class stays `record`, so what a
     * reader does with the row is unchanged: stage it.
     */
    pair?: string;
}
export interface StagingReport {
    root: string;
    /**
     * Why nothing could be measured. Non-empty means `rows` is empty and the
     * result is `unchecked` — a workbench outside a git repository, or a git
     * that would not answer. Different from a clean tree, and never reported as
     * one.
     */
    why: string;
    /** Every porcelain entry under the workbench, classified. Nothing dropped. */
    rows: StagingRow[];
    /** The subset whose `fault` is true. */
    faults: StagingRow[];
    /**
     * A stable identity for the current miss, empty when there is none. Carries
     * every fault row's code and path, so a miss that GROWS — another record left
     * behind by the next commit — reads as a new signature and speaks again,
     * while one that merely persists is reported once. Same contract as
     * `lib/review-coverage.ts`.
     */
    signature: string;
}
/**
 * Which class a workbench-relative path falls in, and why.
 *
 * The order is the contract, and the contract is one sentence: **every location
 * judgment runs first, the name test runs last.** Live state runs before the
 * store test so the session's own history file is not reported as a record it
 * has not finished writing; `stashes/` runs before it too, because a stash
 * snapshot is a frozen copy left behind by the removed stash skills rather
 * than a record this session authored; `archive/migrations/<id>/` runs there as
 * well, because a kept original's path may or may not carry a store segment and
 * the subtree takes one class either way; and `commit-message` runs at the end,
 * claiming only what no store owns and `ROOT_RECORDS` does not name.
 *
 * ## Why `commit-message` no longer runs first
 *
 * It did, so that a message file dropped inside a store was still read as one.
 * `COMMIT_MESSAGE` has no directory scope, so running it first also claimed
 * every authored record whose topic slug happens to say "commit message" —
 * three such records existed in this workbench the day it was filed, one of
 * them the record reporting this very defect — and `stagingSentence` then told
 * the model to delete them. Two failures in one, because the classes are
 * exclusive: the destructive instruction, and the silent suppression of the
 * unstaged `record` fault that same file actually was. Issue `260811-1141_*_any-workbench-file-whose-name-contains-commit-message-is-classified-as-a-commit-message-and-the-model-is-told-to-delete-it.md`.
 *
 * The distinguishing fact was never the name. A leftover message file is one no
 * store owns; an authored record is one a store does. That is a question about
 * location, which is how every other class here is already decided — so the fix
 * is ordering, not a second name pattern.
 *
 * ## What the scoping gives up, stated rather than glossed
 *
 * A commit message genuinely written into `shared/issues/` or a work package's
 * `planning/` is no longer read as a message file. It comes back as an unstaged
 * `record`: the model is told to stage it, not to delete it, so the leftover
 * enters a commit instead of being swept, and the sentence naming
 * `PRESCRIBED_MESSAGE_PATH` is not printed for it. That case is real. It is also
 * the weaker of the two, on two counts — the misread runs in the safe direction
 * (stage, never delete), and the improvisation this class exists to catch is
 * `.commit-msg-tmp` at the workbench root, which the scoping still catches,
 * along with any other spelling anywhere the stores do not reach. The ordering
 * it replaces misread authored records in the destructive direction, and did so
 * demonstrably, three times over, before anything hypothetical was weighed.
 */
export declare function classify(rel: string, sessionHistory: string): {
    klass: EntryClass;
    why: string;
};
/**
 * Every `git status --porcelain` entry under the workbench, classified.
 *
 * `--untracked-files=all` rather than the default: without it git collapses an
 * untracked directory to a single entry, and the file that has to be named —
 * `260810-1723-tasklist-update.md`, inside a directory git was
 * already tracking — is exactly the case where naming the file rather than its
 * directory is the whole report. The issue's own reproduction used the same
 * flag.
 *
 * Paths come out of porcelain relative to the repository toplevel, which is not
 * necessarily the workbench root — the layout allows the workbench to sit below
 * the git toplevel. So the toplevel is read and every path is re-anchored,
 * rather than assumed.
 */
export declare function measureStagingDrift(root: string): StagingReport;
/**
 * The other half of each staged pair that this commit would leave behind,
 * workbench-relative: the staged half's index column is neither blank, `?` nor
 * `D`, and the other half is untracked or modified in the working tree with a
 * blank index column. A deletion is never returned and a staged deletion
 * completes nothing, because adding a deletion is the `f38f37d` defect. A half
 * staged and modified again (`MM`) stays as the caller staged it. The one
 * caller that acts on the answer is `bin/fusion-commit-lock with`.
 */
export declare function missingHalves(rows: StagingRow[]): string[];
interface StagingState {
    /** HEAD as of the previous tool call. "" when none has been recorded. */
    head: string;
    /** The signature last reported to the model. "" when none was. */
    reported: string;
}
/** The throttle record, or an empty one when there is none to read. */
export declare function readStagingState(root: string): StagingState;
/** Write the throttle record. `reported: ""` clears it, so a later miss speaks again. */
export declare function writeStagingState(root: string, state: StagingState): void;
/**
 * HEAD right now, or "" when git will not say (no repository, no commits yet).
 *
 * A timeout takes the same "" on purpose: the caller guards its throttle
 * write on a non-empty head, so a HEAD that could not be read overwrites
 * nothing and the next call compares against the real previous value. It
 * widens toward silence, which is the direction "" already meant here.
 */
export declare function currentHead(root: string): string;
/**
 * Whether HEAD moved since the previous tool call — the trigger, in one place.
 *
 * `previous` is passed in rather than read here, because the caller has already
 * read the throttle record for the signature it also needs and this runs on
 * every guarded tool call; one file read a call is the budget.
 *
 * The first sighting is deliberately NOT a move. There is no previous value to
 * have moved from, and treating the absence of a record as a commit would fire
 * this on the first tool call of every fresh workbench — a report about a
 * commit that did not happen, which is the wolf-crying failure in its purest
 * form. The head is recorded and the answer is `false`.
 *
 * A HEAD that git will not name at all (no repository, or a repository with no
 * commits yet) is likewise not a move: there is no commit for a staging list to
 * have missed.
 */
export declare function headMoved(root: string, previous: string): {
    moved: boolean;
    head: string;
};
/** One row: its class, its porcelain code, its path, and why it is classified so. */
export declare function renderStagingRow(r: StagingRow): string;
/**
 * The sentence handed back to the model when a commit left a record behind.
 *
 * It names the paths rather than counting them, for the reason
 * `lib/review-coverage.ts` names commits rather than counting them: the session
 * that produced this issue could see `git status` at any moment for eighteen
 * commits and the number was never the part nobody read.
 *
 * It also says what NOT to do. An agent told "files were missed by `git add`"
 * reaches for `git add -A`, which over-stages. The defect on the other side was
 * a directory-wide `git add -u`: it staged the deletions of records that had
 * just been renamed, whose successors were untracked, and so took three of them
 * out of HEAD — `f38f37d`, which agrees with the account at the head of this
 * file and with `agents/orchestrator.md` `### Step 4 — commit`. The acceptance for this issue
 * makes the staging shape a constraint rather than a nicety, so the sentence
 * carries it.
 */
export declare function stagingSentence(report: StagingReport, env?: NodeJS.ProcessEnv): string;
export {};
