import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO_ROOT } from "./helpers/guard-harness.js";

// A prompt reads and lists records by `fusion-record show <path>` and `list [<store>]`
// (`rules/fusion-workbench-conventions.md` `## Marker globs`), never by piping a JSON
// `show` or `list` request into the wrapper. The Prior parts keep the JSON: Prior spawns the bundle.
const PIPED = /\{\s*"op"\s*:\s*"(show|list)"[^\n]*\|[^\n]*fusion-record/;

describe("the shipped text cites fusion-record's short forms", () => {
  it("no file in agents/, skills/ or rules/ pipes a show or list request into fusion-record", () => {
    const files = ["agents", "skills", "rules"].flatMap((d) => readdirSync(resolve(REPO_ROOT, d), { recursive: true, encoding: "utf-8" }).filter((f) => f.endsWith(".md")).map((f) => join(d, f)));
    expect(files.filter((f) => PIPED.test(readFileSync(resolve(REPO_ROOT, f), "utf-8")))).toEqual([]);
  });
});
