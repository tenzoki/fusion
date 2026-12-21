import { it, expect } from "vitest"; import { spawnSync } from "node:child_process"; import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
import { pluginRoot } from "./helpers/citation-scan.js"; import { extractBashBlock } from "./helpers/prompt-blocks.js";
// `/fusion:check gitignore` as shipped, in a repository whose workbench is untracked (decision 261214-2148-does-setup-write-ignore-lines-for-per-checkout-state-and-commit-its-own-files.md, option 2); every class L entry is read from the tracking rule's row.
const block = extractBashBlock(readFileSync(join(pluginRoot, "skills", "check", "SKILL.md"), "utf-8"), "## gitignore"), row = readFileSync(join(pluginRoot, "rules", "workbench-tracking.md"), "utf-8").split("\n").find((l) => l.startsWith("| **L.")) ?? "", probes = [...row.split("|")[2].matchAll(/`([^`]+)`/g)].map((m) => `fusion-workbench/${m[1]}${m[1].endsWith("/") ? "x" : ""}`);
const sh = (cwd: string, cmd: string) => spawnSync("bash", ["-c", cmd], { cwd, encoding: "utf-8", env: { ...process.env, HOME: cwd, XDG_CONFIG_HOME: cwd, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" } });
const repo = (ignore: string) => { const d = mkdtempSync(join(tmpdir(), "gitignore-class-l-")); mkdirSync(join(d, "fusion-workbench", ".guard-state"), { recursive: true }); writeFileSync(join(d, "fusion-workbench", "monitor"), "x"); writeFileSync(join(d, ".gitignore"), ignore); sh(d, "git init -q && git add .gitignore && git -c user.name=t -c user.email=t@t commit -qm i"); return d; };
const state = (d: string) => sh(d, "git rev-parse HEAD && git ls-files --stage && cat .gitignore").stdout;
it("appends one line per uncovered class L entry, once, and commits nothing", () => {
  const d = repo("node_modules"), before = sh(d, "git rev-parse HEAD && git ls-files --stage").stdout; expect(probes.length).toBeGreaterThan(7); expect(sh(d, block).stdout).toContain("appended fusion-workbench/.guard-state/* to");
  for (const p of probes) expect(sh(d, `git check-ignore -q --no-index '${p}'`).status, p).toBe(0);
  const once = state(d); expect(once.startsWith(before) && once.includes("node_modules\nfusion-workbench/")).toBe(true); expect(sh(d, block).stdout).toBe(""); expect(state(d)).toBe(once);
});
it("writes nothing where the workbench is ignored whole", () => { const d = repo("fusion-workbench/\n"); expect(sh(d, block).stdout).toBe(""); expect(readFileSync(join(d, ".gitignore"), "utf-8")).toBe("fusion-workbench/\n"); });
