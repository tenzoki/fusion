import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "./helpers/guard-harness.js";

// Plan 261214-2148 step 5 (pilot rank 11): the staging read taken before a commit feeds that commit, not the next.
const text = readFileSync(resolve(REPO_ROOT, "agents/orchestrator.md"), "utf-8");
const between = (a: string, b: string) => text.slice(text.indexOf(a), text.indexOf(b, text.indexOf(a) + a.length));

describe("the staging check feeds this commit's list", () => {
  it("Step 4 item 4 runs fusion-staging-drift, and `## Staging check` no longer says next commit", () => {
    expect(between("4. **Assemble the staging list", "\n5. **Empty the index")).toMatch(/`fusion-staging-drift`[^\n]*`record` row, `PAIR-SPLIT` included, into this list, written out absolute/);
    expect(between("\n## Staging check\n", "\n## ")).not.toMatch(/next commit/);
  });
  it("names the lock's one exception, the missing half of a staged pair, and keeps the shape rule", () => {
    expect(between("\n## Staging check\n", "\n## ")).toMatch(/with one exception: the missing half of a pair you staged, which `fusion-commit-lock with` adds inside the commit and prints/);
    expect(between("4. **Assemble the staging list", "\n5. **Empty the index")).toMatch(/No `-A`, no `-u`, no directory argument, no glob/);
  });
});
