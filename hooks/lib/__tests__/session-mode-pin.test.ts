import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";
import { REPO_ROOT } from "./helpers/guard-harness.js";

// Ruling 261214-2148 (mode, option 2): a mode stated in a session reaches each item filed or claimed later in it.
const read = (rel: string) => readFileSync(resolve(REPO_ROOT, rel), "utf-8").replace(/\s+/g, " ");
it("the orchestrator and the conventions carry the session mode", () => {
  const o = read("rules/orchestrator-packages.md");
  expect(o).toMatch(/A mode the user states for the session is kept with their sentence verbatim and reaches every later File, Claim and Take over in it/);
  expect(o).toMatch(/copy the sentence into the item's narrative in that turn, then `set-mode`/);
  expect(o).toMatch(/a later claim carrying `autonomous` is set `ordinary`/);
  expect(o).toMatch(/so is the held item at once, the sentence copied and the reply naming it and its new mode/);
  expect(o).toMatch(/It never reaches an item another checkout holds/);
  expect(read("rules/fusion-workbench-conventions.md")).toMatch(/from the user's words there or a mode they stated earlier in the session, copied into that item's narrative/);
});
