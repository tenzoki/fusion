import { describe, it, expect, afterAll } from "vitest";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runsOnPrior, systemTempMentions, tempRootLine, tempSentence } from "../temp-paths.js";
import { CASE_TIMEOUT, childEnv, runSessionStart, runTracker, trackerEntry, withProject, type TrackerResult } from "./helpers/guard-harness.js";

// The observation half of `temp-paths.ts`: job 0d's reading of a `Bash`
// command (tracker.ts) and the session-start temp-root line. Both report and
// neither blocks. Every `HOME` here is a scratch directory, so the real
// `~/.fusion-tmp` is never read or written.

const scratch: string[] = [];
afterAll(() => scratch.forEach((d) => rmSync(d, { recursive: true, force: true })));
function mk(prefix: string, base = tmpdir()): string {
  const d = realpathSync(mkdtempSync(join(base, prefix)));
  scratch.push(d);
  return d;
}

// The per-user temp directory under /var/folders, asked of the system rather
// than read from `TMPDIR`, which the launcher points at `~/.fusion-tmp/<id>/`.
// Elsewhere than macOS there is none, and `tmpdir()` stands in.
const VAR_FOLDERS = process.platform === "darwin" ? spawnSync("getconf", ["DARWIN_USER_TEMP_DIR"], { encoding: "utf-8" }).stdout.trim() : tmpdir();

const ROOT = "/Users/me/p";
const HOME = "/Users/me";
const ID = "ab12cd34";

describe("systemTempMentions: the lint's boundary, read over a Bash command", () => {
  it("names literal system temp paths and a bare mktemp", () => {
    expect(systemTempMentions("echo hi > /tmp/x", ROOT, HOME)).toEqual(["/tmp/x"]);
    expect(systemTempMentions("cd /private/tmp && ls", ROOT, HOME)).toEqual(["/private/tmp"]);
    expect(systemTempMentions('C="${TMPDIR:-/tmp}/a"', ROOT, HOME)).toEqual(["/tmp"]);
    expect(systemTempMentions("cat /var/folders/ab/T/x", ROOT, HOME)).toEqual(["/var/folders/ab/T/x"]);
    expect(systemTempMentions("F=$(mktemp); G=$(mktemp -d)", ROOT, HOME)).toEqual(["mktemp", "mktemp -d"]);
  });

  it("names a bare mktemp unless GNU mktemp (not darwin) honours a TMPDIR under ~/.fusion-tmp", () => {
    const inside = `${HOME}/.fusion-tmp/${ID}/`;
    expect(systemTempMentions("mktemp -d", ROOT, HOME, "linux", inside)).toEqual([]);
    expect(systemTempMentions("mktemp -d", ROOT, HOME, "darwin", inside)).toEqual(["mktemp -d"]);
    expect(systemTempMentions("mktemp -d", ROOT, HOME, "linux", "/tmp")).toEqual(["mktemp -d"]);
    expect(systemTempMentions("mktemp -d", ROOT, HOME, "linux", undefined)).toEqual(["mktemp -d"]);
    expect(systemTempMentions("mktemp -d > /tmp/x", ROOT, HOME, "linux", inside)).toEqual(["/tmp/x"]);
  });

  it("names nothing for project, fusion-tmp and templated paths", () => {
    for (const cmd of [
      "echo > ~/.fusion-tmp/ab12cd34/x",
      "echo > /Users/me/.fusion-tmp/ab12cd34/x",
      "echo > /Users/me/p/tmp/x",
      "echo > ./tmp/x",
      "echo > tmp/x",
      "ls /tmpfoo",
      'mktemp "$D/x.XXXXXX"',
      'mktemp -p "$D"',
    ]) {
      expect(systemTempMentions(cmd, ROOT, HOME), cmd).toEqual([]);
    }
  });

  it("spares a root and a HOME that themselves lie under /var/folders, in either spelling", () => {
    const root = mk("tp-root-", VAR_FOLDERS);
    const home = mk("tp-home-", VAR_FOLDERS);
    if (process.platform === "darwin") expect(root.startsWith("/private/var/folders/"), root).toBe(true);
    const short = root.replace(/^\/private(?=\/var\/)/, "");
    const cmd = `ls ${root}/a ${short}/b ${home}/.fusion-tmp/${ID}/c`;
    expect(systemTempMentions(cmd, root, home)).toEqual([]);
    expect(systemTempMentions(`${cmd} /tmp/z`, root, home)).toEqual(["/tmp/z"]);
  });

  it("the sentence names each mention, the helper and the rule, and says nothing was blocked", () => {
    const s = tempSentence(["/tmp/x", "mktemp"]);
    for (const part of ["`/tmp/x`", "`mktemp`", "bin/fusion-tmp", "## Intermediate files", "Nothing was blocked."]) {
      expect(s).toContain(part);
    }
  });
});

describe("tempRootLine: the session-start line's three branches", () => {
  it("is null when both variables resolve to ~/.fusion-tmp/<id>, and with no id or no HOME", () => {
    const home = mk("tp-line-");
    const dir = join(home, ".fusion-tmp", ID);
    mkdirSync(dir, { recursive: true });
    expect(tempRootLine({ CLAUDE_CODE_TMPDIR: dir, TMPDIR: `${dir}/` }, home, ID)).toBeNull();
    expect(tempRootLine({}, home, undefined)).toBeNull();
    expect(tempRootLine({}, undefined, ID)).toBeNull();
  });

  it("names each variable that is unset or elsewhere, and the launcher first", () => {
    const home = mk("tp-line-");
    const dir = join(home, ".fusion-tmp", ID);
    mkdirSync(dir, { recursive: true });
    const line = tempRootLine({ CLAUDE_CODE_TMPDIR: dir, TMPDIR: "/var/folders/x/T/" }, home, ID)!;
    expect(line.startsWith("fusion: start sessions with `fusion`")).toBe(true);
    expect(line).toContain("TMPDIR is /var/folders/x/T/");
    expect(line).not.toContain("CLAUDE_CODE_TMPDIR is");
    expect(tempRootLine({ TMPDIR: `${dir}/` }, home, ID)).toContain("CLAUDE_CODE_TMPDIR is unset");
  });
});

describe("the hooks carry it: tracker job 0d and the session-start envelope", () => {
  it(
    "the tracker adds the sentence on Bash only, and stays silent on a clean command",
    () => {
      withProject((project) => {
        const env = { HOME: mk("tp-home-") };
        const hit = runTracker(project.root, "Bash", { command: "echo hi > /tmp/x" }, env);
        expect(hit.hookSpecificOutput?.additionalContext).toContain("`/tmp/x`");
        expect(runTracker(project.root, "Bash", { command: `ls ${project.root}/a` }, env)).toEqual({});
        expect(runTracker(project.root, "Read", { file_path: "/tmp/x" }, env)).toEqual({});
      });
    },
    CASE_TIMEOUT,
  );

  // `runTracker` fixes the session id, and the throttle's subject is that id.
  const bashAs = (root: string, session: string | undefined, command: string, env: Record<string, string>): string | undefined => {
    const input = JSON.stringify({ session_id: session, hook_event_name: "PostToolUse", tool_name: "Bash", tool_input: { command } });
    const run = spawnSync(trackerEntry().bin, trackerEntry().args, { cwd: root, encoding: "utf-8", env: childEnv(env), input });
    return (JSON.parse(run.stdout) as TrackerResult).hookSpecificOutput?.additionalContext;
  };

  it(
    "names each mention once per session, again to another session, and every time with no session id",
    () => {
      withProject(({ root }) => {
        const env = { HOME: mk("tp-home-") };
        expect(bashAs(root, "s1", "ls /tmp/a", env)).toBe(tempSentence(["/tmp/a"]));
        expect(bashAs(root, "s1", "ls /tmp/a", env)).toBeUndefined();
        expect(bashAs(root, "s1", "ls /tmp/a /tmp/b", env)).toBe(tempSentence(["/tmp/b"]));
        expect(bashAs(root, "s2", "ls /tmp/a", env)).toBe(tempSentence(["/tmp/a"]));
        expect([1, 2].map(() => bashAs(root, undefined, "ls /tmp/a", env))).toEqual(Array(2).fill(tempSentence(["/tmp/a"])));
      });
    },
    CASE_TIMEOUT,
  );

  it(
    "session-start adds the line with a checkout id and an unset CLAUDE_CODE_TMPDIR, and not without an id",
    () => {
      // TMPDIR stays as it is: the spawned hook's tsx binds a socket under it,
      // and a scratch `~/.fusion-tmp/<id>` is past the AF_UNIX length limit.
      withProject((project) => {
        const idFile = join(project.root, "fusion-workbench", ".checkout-id");
        writeFileSync(idFile, `${ID}\n`);
        const saved = { HOME: process.env.HOME, CC: process.env.CLAUDE_CODE_TMPDIR };
        const message = () => runSessionStart(project.root).hookSpecificOutput?.systemMessage ?? "";
        try {
          process.env.HOME = mk("tp-home-");
          delete process.env.CLAUDE_CODE_TMPDIR;
          expect(message()).toContain("CLAUDE_CODE_TMPDIR is unset");
          rmSync(idFile);
          expect(message()).not.toContain("start sessions with `fusion`");
        } finally {
          process.env.HOME = saved.HOME;
          if (saved.CC === undefined) delete process.env.CLAUDE_CODE_TMPDIR;
          else process.env.CLAUDE_CODE_TMPDIR = saved.CC;
        }
      });
    },
    CASE_TIMEOUT,
  );
});

// The environment Prior gives every hook it runs (`commandEnvironment`,
// `Prior: internal/supervisor/exec.go`): both plugin roots at its mount, and
// HOME at the container's /tmp.
const ON_PRIOR = { FUSION_PLUGIN_ROOT: "/opt/fusion", CLAUDE_PLUGIN_ROOT: "/opt/fusion", HOME: "/tmp" };

describe("on Prior neither temp message is given", () => {
  it("reads Prior only from both plugin roots at its mount", () => {
    expect(runsOnPrior(ON_PRIOR)).toBe(true);
    expect(runsOnPrior({})).toBe(false);
    expect(runsOnPrior({ FUSION_PLUGIN_ROOT: "/opt/fusion" })).toBe(false);
    expect(runsOnPrior({ CLAUDE_PLUGIN_ROOT: "/opt/fusion" })).toBe(false);
    expect(runsOnPrior({ FUSION_PLUGIN_ROOT: "/Users/me/.fusion", CLAUDE_PLUGIN_ROOT: "/Users/me/.fusion" })).toBe(false);
    // HOME decides nothing: tests and conformance set it per run.
    expect(runsOnPrior({ HOME: "/tmp" })).toBe(false);
  });

  it(
    "job 0d: the tracker gives no temp instruction on Prior and its exact sentence elsewhere",
    () => {
      withProject((project) => {
        const command = 'C="${TMPDIR:-/tmp}/fusion-archive-a"';
        const onClaude = runTracker(project.root, "Bash", { command }, { HOME: mk("tp-home-"), CLAUDE_PLUGIN_ROOT: "/Users/me/.fusion", FUSION_PLUGIN_ROOT: "/Users/me/.fusion" });
        expect(onClaude.hookSpecificOutput?.additionalContext).toBe(tempSentence(["/tmp"]));
        expect(runTracker(project.root, "Bash", { command }, ON_PRIOR)).toEqual({});
      });
    },
    CASE_TIMEOUT,
  );

  it(
    "temp-root line: session-start does not advise the launcher on Prior and keeps its exact line elsewhere",
    () => {
      withProject((project) => {
        writeFileSync(join(project.root, "fusion-workbench", ".checkout-id"), `${ID}\n`);
        const names = ["HOME", "CLAUDE_CODE_TMPDIR", "FUSION_PLUGIN_ROOT", "CLAUDE_PLUGIN_ROOT"] as const;
        const saved = names.map((n) => process.env[n]);
        const message = () => runSessionStart(project.root).hookSpecificOutput?.systemMessage ?? "";
        try {
          const home = mk("tp-home-");
          process.env.HOME = home;
          delete process.env.CLAUDE_CODE_TMPDIR;
          delete process.env.FUSION_PLUGIN_ROOT;
          delete process.env.CLAUDE_PLUGIN_ROOT;
          const line = tempRootLine(process.env, home, ID)!;
          expect(line).toContain("start sessions with `fusion`");
          expect(message()).toContain(line);

          Object.assign(process.env, ON_PRIOR);
          expect(tempRootLine(process.env, "/tmp", ID)).toBeNull();
          expect(message()).not.toContain("start sessions with `fusion`");
        } finally {
          names.forEach((n, i) => {
            if (saved[i] === undefined) delete process.env[n];
            else process.env[n] = saved[i];
          });
        }
      });
    },
    CASE_TIMEOUT,
  );
});
