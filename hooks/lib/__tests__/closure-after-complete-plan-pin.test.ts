import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";
import { REPO_ROOT } from "./helpers/guard-harness.js";

// A complete plan names closure as the next step; the finish and the clauses are one question; the log strings stay
// fixed, because `skills/cadence/SKILL.md` and the readers of older logs match on them.
it("closure follows a complete plan, in one question, with its log strings unchanged", () => {
  const text = readFileSync(resolve(REPO_ROOT, "rules/orchestrator-packages.md"), "utf-8");
  const closing = text.slice(text.indexOf("\n## Closing a work package\n"));
  for (const said of [
    "When the last step of the package's plan is done, closing it is the next step",
    "In an autonomous package, close it without asking.",
    "A report or your memory is not evidence.",
    "Put one question to the user: whether to finish, with every clause that was not shown to hold",
    "Doubt goes to the user.",
    "A clause that does not hold does not stop the finish; it goes into the closure note.",
    "`Circle stop conditions` (this exact text)",
    "`holds — judged on <evidence>`",
    "`do not finish`",
    "`clause N: not put — answered by **Mode:** autonomous on <package>`",
  ]) {
    expect(closing).toContain(said);
  }
});
