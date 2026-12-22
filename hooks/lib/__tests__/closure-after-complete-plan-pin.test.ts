import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "./helpers/guard-harness.js";

// Plan 261214-2148 step 6 (pilot ranks 6 and 8): a complete plan names closure as the next step, and
// closing asks the Finish and the clauses as one question. Step 6 of plan 261217-2212: the orchestrator judges each
// clause against evidence it cites and puts every other clause to the user.
const text = readFileSync(resolve(REPO_ROOT, "agents/orchestrator.md"), "utf-8");
const between = (a: string, b: string) => text.slice(text.indexOf(a), text.indexOf(b, text.indexOf(a)));

describe("closure follows a complete plan, in one question", () => {
  it("Step 5 names closing once the bound plan is done, offers it, and runs it under autonomous", () => {
    const step5 = between("\n### Step 5 ", "\n## Review coverage");
    expect(step5).toMatch(/every step of the held item's bound plan is `done` \(one `show`\), it is closing that item, offered in the question/);
    expect(step5).toMatch(/under `mode` `autonomous` the field confirms that finish \(\*\*Human approval rules\*\*\) and \*\*Closing a work package\*\* runs/);
  });
  it("`## Closing a work package` puts the Finish and the clauses as one question, log strings unchanged", () => {
    const closing = between("\n## Closing a work package\n", "\n## Ending the session");
    expect(closing).toContain("The user says when an item is done, or under `autonomous` the field once its plan is complete");
    expect(closing).toContain("the question confirms the Finish alone. Otherwise judge each remaining clause on its own against evidence read in this step: a command run again with its exit code, a file's content, a commit. An executor's report and your memory are not evidence.");
    expect(closing).toContain("**Every other clause goes to the user**, with what is missing: one the evidence contradicts, one no evidence decides, one that rests on judgement. Doubt goes to the user.");
    expect(closing).toContain("a judged clause reads `holds — judged on <evidence>`, so a grep separates the two sources.");
    expect(closing).not.toContain("put **all** remaining clauses");
    expect(closing).toContain("One stop for the Finish and every clause:");
    expect(closing).toContain("Its last option is *do not finish*. Choosing it declines the Finish: no status write, the item stays claimed, and the log carries one `gate_response` reading `do not finish`.");
    expect(closing).toContain("A clause marked as not holding does not stop the Finish: the status write goes ahead, and the clause goes into the closure note, which carries each judged clause with its evidence.");
    expect(closing).toContain("Emit `gate_hit` once with reason `Circle stop conditions` — that exact string — also when every clause was shown to hold");
    expect(closing).toContain("`clause N: not put — answered by **Mode:** autonomous on <container>`");
  });
});
