import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { pluginRoot } from "./helpers/citation-scan.js";
import { CASE_TIMEOUT } from "./helpers/guard-harness.js";
import { withJsonProject } from "./helpers/json-workbench.js";

// The orchestrator prompt is in the context of every turn of every session, so
// it is held short; what it leaves out stands in the files its trigger table
// names; and the commands it prints are run here as it prints them.
const CEILING = 16_384;
const FILE = join(pluginRoot, "agents", "orchestrator.md");
const core = readFileSync(FILE, "utf-8");
/** From heading `from` to heading `to`; a template inside a section holds headings of its own. */
const section = (from: string, to = ""): string => core.split(`\n## ${from}\n`)[1]?.split(`\n## ${to}\n`)[0] ?? "";
const blocks = (text: string, lang: string): string[] => [...text.matchAll(new RegExp("```" + lang + "\\n([\\s\\S]*?)```", "g"))].map((m) => m[1]);

it("stays under the ceiling, and every trigger file it names exists", () => {
  expect(statSync(FILE).size, "cut the core or move a rare procedure to a trigger file").toBeLessThanOrEqual(CEILING);
  const files = [...section("When to read more").matchAll(/\| `(rules\/[a-z-]+\.md)` \|/g)].map((m) => m[1]);
  expect(new Set(files).size).toBeGreaterThanOrEqual(3);
  expect(files.filter((f) => !existsSync(join(pluginRoot, f)))).toEqual([]);
});

it("the decision and commit calls it prints leave one commit: the work, the record pair and the event row", () => {
  withJsonProject((p) => {
    const env = { ...process.env, FUSION_PLUGIN_ROOT: pluginRoot, FUSION_PERSON: "Test Person <t@example.com>", FUSION_CHECKOUT: "5e8248d7", GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null" };
    const sh = (script: string): string => {
      const r = spawnSync("bash", ["-ec", script], { cwd: p.root, encoding: "utf-8", env });
      expect(r.status, `${script}\n${r.stdout}${r.stderr}`).toBe(0);
      return r.stdout.trim();
    };
    const log = "fusion-workbench/orchestrator-events.jsonl";
    writeFileSync(join(p.root, log), '{"seed":0}\n');
    writeFileSync(join(p.root, ".gitignore"), "fusion-workbench/.*\n!fusion-workbench/.fusion-setup\n");
    sh("git init -q && git config user.name t && git config user.email t@example.com && git add -A && git commit -qm base");
    writeFileSync(join(p.root, log), '{"seed":0}\n{"seed":1}\n');

    // The placeholders the prompt tells its reader to fill in, filled in.
    const fill = (t: string) => t.replaceAll("STAMP-<topic>", "261223-0900-a-choice").replaceAll("$OUT_DECISION", "shared/decisions");
    const text = section("Decisions and defects", "Commit");
    mkdirSync(join(p.workbench, "shared", "decisions"), { recursive: true });
    const record = "fusion-workbench/shared/decisions/261223-0900-a-choice";
    writeFileSync(join(p.root, `${record}.md`), fill(blocks(text, "markdown")[0]));
    sh(fill(blocks(text, "bash")[0]));
    expect(JSON.parse(readFileSync(join(p.root, `${record}.record.json`), "utf-8")).control.state).toBe("answered");

    writeFileSync(join(p.root, "work.txt"), "done\n");
    const paths = ["work.txt", `${record}.md`, `${record}.record.json`].map((f) => `'${join(p.root, f)}'`).join(" ");
    sh(blocks(section("Commit", "Safety"), "bash")[0].replace("'/absolute/path/one' '/absolute/path/two'", paths));
    expect(sh("git rev-list --count HEAD")).toBe("2");
    expect(sh("git show --name-only --format= HEAD").split("\n").sort()).toEqual([log, `${record}.md`, `${record}.record.json`, "work.txt"].sort());
  });
}, CASE_TIMEOUT);

it("its commit call concludes a conflicted merge, pick and squash with the other side's changes, and its log commit frees a branch switch", () => {
  withJsonProject((p) => {
    const env = { ...process.env, FUSION_PLUGIN_ROOT: pluginRoot, FUSION_SESSION_ID: "sid", FUSION_PERSON: "T <t@example.com>", FUSION_CHECKOUT: "5e8248d7", GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null" };
    const sh = (script: string, status = 0): string => {
      const r = spawnSync("bash", ["-ec", script], { cwd: p.root, encoding: "utf-8", env });
      expect(r.status, `${script}\n${r.stdout}${r.stderr}`).toBe(status);
      return r.stdout.trim();
    };
    const text = section("Commit", "Safety");
    const commit = (file: string) => sh(blocks(text, "bash")[0].replace("'/absolute/path/one' '/absolute/path/two'", `'${join(p.root, file)}'`));
    const settle = /`("\$FUSION_PLUGIN_ROOT[^`]*orchestrator-events\.jsonl)`/.exec(text)?.[1] ?? "exit 9";
    writeFileSync(join(p.root, "fusion-workbench/orchestrator-events.jsonl"), '{"seed":0}\n');
    writeFileSync(join(p.root, ".gitignore"), "fusion-workbench/.*\n!fusion-workbench/.fusion-setup\n");
    sh("git init -q -b main && git config user.name t && git config user.email t@example.com && echo 0 | tee a other > stray && git add -A && git commit -qm base");
    sh("git checkout -qb x && echo x | tee a other > added && git add -A && git commit -qm x && git checkout -q main && echo m > a && git commit -qam m && git tag start");
    for (const [begin, parents] of [["git merge x", 2], ["git cherry-pick x", 1], ["git merge --squash x", 1]] as const) {
      sh(`git checkout -q -f -B main start && ! ${begin} && echo resolved > a`);
      commit("a");
      expect(sh("git log -1 --format=%p").split(" ").length, begin).toBe(parents);
      expect(sh("git show HEAD:a HEAD:other HEAD:added; git status --porcelain"), begin).toBe("resolved\nx\nx\n M fusion-workbench/orchestrator-events.jsonl");
    }
    // With nothing to conclude, what somebody else staged stays out.
    sh("echo 1 > stray && git add stray && echo 2 > a");
    commit("a");
    expect(sh("git show HEAD:stray")).toBe("0");
    sh("git reset -q && git checkout -q -- stray");
    sh("git checkout -q start", 1);
    sh(settle);
    sh("git checkout -q start");
    expect(sh("git status --porcelain")).toBe("");
  });
}, CASE_TIMEOUT);
