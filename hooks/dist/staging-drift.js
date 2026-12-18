/**
 * The staging-drift check, printed for a human or an agent to read.
 *
 * The computation is `lib/staging-drift.ts`; this is one of its two callers.
 * The other is `hooks/tracker.ts`, the PostToolUse hook, which runs it unasked
 * on the tool call that moved HEAD. Read that module's header for the defect
 * (issue `260811-0114_*_the-queue-rebuild-and-its-history-file-never-entered-a-commit-and-survive-only-in-the-working-tree.md`) and for why the trigger is a measured HEAD rather than
 * a `Bash` command's text.
 *
 * Called through `bin/fusion-staging-drift` by `agents/orchestrator.md`
 * `## Staging check` at its two points, `### Step 4 — commit` item 4 and
 * `## Ending the session` before the report — plus anyone at a terminal who
 * wants to know what the workbench is holding that no commit carries.
 *
 * `--missing-halves` prints instead the absolute path of each pair's other
 * half that the current index leaves behind (`missingHalves`), one per line,
 * and stages nothing. Its caller is the `pre-commit` wrapper of
 * `bin/fusion-commit-lock with`, the one place that adds what it names.
 *
 * Output, one `KEY=value` per line in the shape `bin/fusion-review-coverage`
 * uses, then one line per entry:
 *
 *   anchor=workbench-root
 *   head=5ef92eb
 *   rows=4
 *   unstaged=2
 *   verdict=unstaged
 *     record          M circles/<dir>/_t_circle.md  UNSTAGED  (a Circle record)
 *     record         ?? 260810-1723-tasklist-update.md  UNSTAGED  (…)
 *     in-flight       M orchestrator-events.jsonl  (append-only — …)
 *     unclassified   ?? stilwerk/chat-voice-de.yaml  (not a record store …)
 *
 * A `record` row whose other half of a JSON pair is staged while it is not
 * carries `PAIR-SPLIT` in place of `UNSTAGED`, and its reason names both paths:
 *
 *     record         ?? work-packages/<dir>/<dir>.md  PAIR-SPLIT  (pair-split: <dir>/package.json is staged …)
 *
 * **Every entry is printed, in all four classes.** The read is taken on purpose,
 * at a commit and at the session's end, and a deliberate read should be complete: a file this check is
 * silent about is a file the reader has to discover some other way, which is
 * the shape of the defect it answers. Only `record` and `commit-message` rows
 * carry `UNSTAGED` and only those reach `verdict=`, so a complete listing costs
 * the reader nothing in false alarms.
 *
 * ## Exit codes, and the one that is deliberately NOT here
 *
 *   0  the check ran. `verdict=` says what it found.
 *   1  usage error.
 *   2  no fusion workbench above the working directory; nothing to check.
 *
 * **Finding an unstaged record is not an error exit**, for the reason
 * `bin/fusion-review-coverage` gives at the same place (issue `260810-0710_*_the-drift-checks-last-line-makes-the-whole-block-exit-non-zero-when-no-circle-is-active.md`): a
 * check that hands its result to an exit code teaches its reader to ignore
 * that code, and a commit step that legitimately leaves a record still in flight
 * would then be reporting failure where nothing is wrong. The result is a line
 * of output, where a reader can see which row produced it.
 */
import { join } from "node:path";
import { currentHead, measureStagingDrift, missingHalves, renderStagingRow, } from "./lib/staging-drift.js";
import { findWorkbenchRoot } from "./lib/workbench-root.js";
import { exitZeroOnStdoutEpipe } from "./lib/fail-open.js";
// The reader may close stdout first; see exitZeroOnStdoutEpipe.
exitZeroOnStdoutEpipe();
const USAGE = "usage: fusion-staging-drift [--missing-halves]";
function main(argv) {
    const halves = argv.length === 1 && argv[0] === "--missing-halves";
    if (argv.length > 0 && !halves) {
        process.stderr.write(`fusion-staging-drift: unknown argument ${JSON.stringify(argv[0])}\n${USAGE}\n`);
        return 1;
    }
    const root = findWorkbenchRoot();
    if (root === null) {
        process.stderr.write("fusion-staging-drift: no fusion workbench above the working directory — nothing to check.\n");
        return 2;
    }
    const report = measureStagingDrift(root);
    if (halves) {
        const paths = missingHalves(report.rows).map((p) => join(root, "fusion-workbench", p));
        if (paths.length > 0)
            process.stdout.write(paths.join("\n") + "\n");
        return 0;
    }
    const out = ["anchor=workbench-root"];
    if (report.why !== "") {
        out.push("rows=0", "unstaged=0", "verdict=unchecked", `why=${report.why}`);
        process.stdout.write(out.join("\n") + "\n");
        return 0;
    }
    const head = currentHead(root);
    out.push(`head=${head === "" ? "(none)" : head.slice(0, 7)}`, `rows=${report.rows.length}`, `unstaged=${report.faults.length}`, `verdict=${report.faults.length > 0 ? "unstaged" : "clean"}`);
    for (const r of report.rows)
        out.push(renderStagingRow(r));
    process.stdout.write(out.join("\n") + "\n");
    return 0;
}
process.exitCode = main(process.argv.slice(2));
