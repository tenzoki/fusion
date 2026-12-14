import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "./helpers/guard-harness.js";

// Plan 261214-2148 step 7 (pilot rank 14): a plan's verification command reaches a record by basename, never by a store path.
describe("the planner's step format names a record by basename in commands", () => {
  it("carries the sentence", () => expect(readFileSync(resolve(REPO_ROOT, "agents/implementation-planner.md"), "utf-8")).toContain("A verification command names a record by its basename, `fusion-record show <basename>` or `find \"$WORKBENCH\" -name '<basename>'`, never by a store path."));
});
