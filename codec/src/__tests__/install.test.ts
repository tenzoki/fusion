// ---------------------------------------------------------------------------
// "Keine Installation aus dem Source-Checkout nötig": `install.sh` installs a
// tarball-shaped copy of the tree into a scratch home, and the installed
// `bin/fusion-record` answers a `show` on the scratch workbench with `node`
// the only runtime (FJ01 step 7; the spec's row FJ01). So do the two helpers
// that read scope and order from JSON (FJ03a step 5).
//
// ## What is installed
//
// `git archive HEAD` extracted into a temp directory under the prefix the
// GitHub tarball uses (`fusion-<ref>/`), then the WORKING TREE's `install.sh`,
// `bin/fusion-record` and `.gitignore` copied over it. Until the commit that
// carries FJ01 steps 6 and 7 this is what proves the working tree: HEAD has
// no `bin/fusion-record` and no `codec` in the installer's copy list, so the
// archive alone would prove the previous release. After that commit the copy
// changes nothing and the archive alone proves the tree. The copy is not
// widened: an uncommitted change to any other file is not what this test is
// about.
//
// ## No network, no host tools
//
// `install.sh` always downloads over HTTPS from GitHub and has no override for
// the URL. It is run here with a PATH that holds exactly one directory: links
// to `node`, `bash`, `tar` and the coreutils the installer and the wrapper
// call, plus two stubs, `claude` (exit 0: the installer dies without it and
// checks only presence) and `curl` (copies the local tarball built from the
// extract to the `-o` target and never opens a socket). What the installer
// then sees is the tarball it would have downloaded, and what the wrapper
// then runs is `node` alone: no `npm`, no `node_modules`, no `git` (the scope
// case below adds `git` for `bin/fusion-identity`, and says so).
//
// ## The helpers that read through the record client (FJ03a step 5)
//
// `bin/fusion-claimed-package` and `bin/fusion-work-order` do not go through
// `bin/fusion-record`: each execs a compiled entry under `hooks/dist/`, whose
// record client resolves the bundle relative to itself. Two cases run them
// from the installed copy, so what is proven is the install's helpers, its
// `hooks/dist/` and its bundle resolution, and not a copy a test holds. Each
// project is a `git init` directory whose workbench starts from the manifest
// and the setup marker of the INSTALLED `codec/fixtures/workbench/`; every
// package in it is written by the kernel, through the installed
// `bin/fusion-record` (`create`, `claim`, `set-dependencies`), as
// `hooks/lib/__tests__/helpers/json-workbench.ts` does for the hook suite.
// `bin/fusion-work-order` runs on the one PATH directory above. The scope
// helper asks `bin/fusion-identity` which checkout this is, and that program
// calls `git` and a few more coreutils; they sit in a second directory that
// is on PATH for the scope case and for preparing a project, and for nothing
// else. `node` stays the only runtime in both.
//
// A third case (FJ03b step 7) runs the citation check, the plan-size check, a
// sweep dry run and staging drift the same way, all four on that second PATH,
// since staging drift reads `git status`. It asserts the format they read, one
// artefact under two names, and one PAIR-SPLIT row.
//
// A fourth case (initialize plan, step 9) starts from an EMPTY
// `fusion-workbench/`: the installed `bin/fusion-record` writes the manifest
// with `initialize`, and only then does the test write `.fusion-setup`, in
// the order Setup will take. The two FJ03a helpers then read that workbench
// as an empty JSON one. The same request over a v12 directory is refused and
// leaves it byte-identical, with no `.json-state/`.
//
// A fifth case (FJ03c step 9) runs the skill blocks the install SHIPS, read
// out of its `skills/*/SKILL.md` and run by `bash` verbatim, placeholders
// filled and nothing else changed: Setup's Step 0 twice (it initialises, then
// reuses), wp's gate and filing block, discuss's roots, begin and close. Between
// them `bin/fusion-write` claims, is refused a release in a copy of the project
// holding another checkout identifier (exit 5), releases and files a reviewer's
// evidence. The log then holds one `record_change` row per landed revision,
// matched by key, and a re-send, twice, adds none. The blocks run on the second
// PATH plus `date`, `awk` and `basename` (SKILL_TOOLS); wp's `autonomous` block is
// not run, since it hashes with `shasum`, a perl program. Then (archive revision
// step 13) archive's gate and its three JSON blocks: the tier selection from
// `list`, the survey, which holds a closed issue the live package references and
// a done package holding that package's evidence, and the move of a closed issue
// and a done package; a natural-language list naming `workbench.json` and
// `.json-state/` is refused by name; check's fence line reads none, a fence, and
// an unreadable fence file.
//
// A sixth case (archive revision step 11) runs Setup's Step 0, files through
// `bin/fusion-write` a closed issue and a done package holding a review and
// its evidence, and a live package whose `references` name the issue, sent
// through `bin/fusion-record` since `bin/fusion-write` writes no references.
// `bin/fusion-archive survey` holds the issue and the live package and offers
// the done one, and `move` archives it. The store then validates, reconciles
// clean, stands unfenced and refuses a foreign transition field, and four
// installed readers exit 0 naming nothing archived, on the same PATHs.
//
// A seventh case (FJ04 step 11) takes two v11-named twins of the installed
// `codec/fixtures/legacy-v12/` with thirty more live issues (three chunks)
// through `/fusion:migrate`'s shipped Steps 1, 2 and 4 (the rename block),
// then `bin/fusion-migrate`: every blocking finding repaired with answers
// the test supplies, `run`. On the first twin one open and one terminal
// record read back through the installed `bin/fusion-record` and readers,
// `bin/fusion-write` claims the open package, and a second `run` is a no-op.
// The second twin's run dies after chunk 2 in a copy of the install whose
// bundle is a stand-in that discards chunk 2's answer; the installed copy
// resumes it, rolls it back after activation and restores the backup. Every
// call runs with PATH, HOME and FUSION_PLUGIN_ROOT alone, and the case
// asserts that no PATH entry and no HOME entry names Prior. An eighth case
// runs `bin/fusion-migrate survey` with `node` absent from PATH: the Node
// refusal, nothing written.
//
// A ninth case (FJ03d, issue 261005-0741) runs the shipped gate blocks of wp,
// discuss and archive on a legacy workbench: each reads `"state":"legacy"`
// and writes nothing, and the section's prose after the block stops on that
// line by name and points at `/fusion:migrate`. The stop is prose; dropping
// the sentence or the state line turns the case red.
//
// A tenth case group (plan 261007-1836 step 6) runs reconcile's, cadence's,
// check's `## gitignore`, migrate's Step 7 Node gate and help's blocks the same
// way; its own comment, above it, says how.
//
// An eleventh case (FJ05 plan step 7, request 62) takes claims over through
// the installed `bin/fusion-write` alone, no Prior present: a package claimed
// by the absent checkout `deadbeef` is taken over with a `user-word` source and
// released by its new holder, after a non-holder's release exits 5; a second
// goes A to B to C; a third goes A to B, release, an ordinary claim by C, C to
// D, the transfer sequence Prior's answer to 62 adds. The checkout is switched
// by rewriting `.checkout-id`, as a copy of the project would carry another.
//
// A twelfth case (plan 261027-2252 step 6) runs the INSTALLED launcher with a
// stub `claude` that prints the two temp variables, `HOME` a scratch
// directory. In a set-up project both name `$HOME/.fusion-tmp/<checkout-id>`
// over inherited values; outside one the launcher sets neither and an
// inherited `TMPDIR` passes through. Neither `install.sh` nor the launcher it
// writes names a fixed system temp path. `fusion-identity`'s mint notice
// reaches stderr on the first start and after `.checkout-id` is removed, and
// only then.
//
// ## Loud, never silent
//
// `git archive` failing, a tool absent from the host, or the installer
// exiting non-zero each FAIL naming the reason. Nothing here skips: the
// precondition the plan named (`claude` on PATH) is met by the stub.
// ---------------------------------------------------------------------------

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import { platform, release } from "node:os";
import { delimiter, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const CODEC_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const REPO_ROOT = resolve(CODEC_DIR, "..");
const FIXTURE = join(CODEC_DIR, "fixtures", "workbench");
const OPEN = "work-packages/260928-1200-parser-fix/package.json";

/** The working-tree files copied over the HEAD extract; see the header. */
const WORKING_TREE_FILES = ["install.sh", "bin/fusion-record", ".gitignore"];
/** What the installer and the wrapper call, besides `node`. */
const HOST_TOOLS = ["bash", "tar", "cp", "rm", "mkdir", "cat", "chmod", "find", "head", "sed", "mktemp", "dirname"];
/** GNU tar spawns `gzip` for `-z`; bsdtar does not. Linked when present, not required. */
const OPTIONAL_TOOLS = ["gzip"];
/** What `bin/fusion-identity` calls beyond HOST_TOOLS; on PATH for the scope case and for preparing a project. */
const IDENTITY_TOOLS = ["git", "od", "tr", "grep", "sort", "wc", "ls"];
/** What the shipped skill blocks call beyond both lists: discuss's stamp, `bin/fusion-session-domain`'s `awk`, archive's `basename`, the `mv` and `rmdir` of migrate's rename block, and the `tail` and `cut` of `bin/fusion-cadence-anchor`, cadence's window block and check's `## gitignore` loop. */
const SKILL_TOOLS = ["date", "awk", "basename", "mv", "rmdir", "tail", "cut"];

interface Install {
  tmp: string;
  /** The extracted tree, `<tmp>/src/fusion-head`. */
  src: string;
  tarball: string;
  /** The one directory on PATH. */
  path: string;
  home: string;
  bin: string;
  /** The installer's run. */
  status: number | null;
  stdout: string;
  stderr: string;
  failure: string | null;
}

let install: Install;

const output = (r: ReturnType<typeof spawnSync>): string => `${String(r.stderr ?? "").trim() || String(r.stdout ?? "").trim() || r.error?.message || "no output"}`;

function findOnHostPath(tool: string): string | null {
  for (const dir of (process.env.PATH ?? "").split(delimiter)) {
    if (dir.length === 0) continue;
    const abs = join(dir, tool);
    if (existsSync(abs)) return abs;
  }
  return null;
}

function stub(dir: string, name: string, body: string): void {
  const file = join(dir, name);
  writeFileSync(file, `#!/usr/bin/env bash\n${body}\n`);
  chmodSync(file, 0o755);
}

function run(cmd: string, args: string[], opts: { cwd?: string; input?: string; env?: NodeJS.ProcessEnv } = {}) {
  return spawnSync(cmd, args, { encoding: "utf-8", ...opts });
}

// The fixtures sit under the real path of `/tmp`, not `os.tmpdir()`: a `TMPDIR`
// inside a git work tree or a fusion project would put every fixture, and the
// launcher case's "outside a fusion project", inside one. Checked before use.
function assertOutsideRepoAndWorkbench(dir: string): void {
  const git = run("git", ["-C", dir, "rev-parse", "--show-toplevel"], { env: { PATH: process.env.PATH } });
  if (git.status === 0) throw new Error(`fixture base ${dir} lies inside the git work tree ${git.stdout.trim()}`);
  for (let d = dir; ; d = dirname(d)) {
    if (existsSync(join(d, "fusion-workbench", ".fusion-setup"))) throw new Error(`fixture base ${dir} lies inside the fusion project ${d}`);
    if (dirname(d) === d) break;
  }
}

beforeAll(() => {
  const tmp = realpathSync(mkdtempSync(join(realpathSync("/tmp"), "fusion-install-")));
  assertOutsideRepoAndWorkbench(tmp);
  const src = join(tmp, "src", "fusion-head");
  install = { tmp, src, tarball: join(tmp, "fusion-head.tar.gz"), path: join(tmp, "path"), home: join(tmp, "home"), bin: join(tmp, "bin"), status: null, stdout: "", stderr: "", failure: null };
  const fail = (why: string): void => {
    install.failure = why;
  };

  // 1. The tree at HEAD, then the working-tree files over it.
  mkdirSync(src, { recursive: true });
  const headTar = join(tmp, "head.tar");
  const archive = run("git", ["archive", "--format=tar", "-o", headTar, "HEAD"], { cwd: REPO_ROOT });
  if (archive.status !== 0) return fail(`\`git archive HEAD\` failed in ${REPO_ROOT}: ${output(archive)}`);
  const untar = run("tar", ["-xf", headTar, "-C", src]);
  if (untar.status !== 0) return fail(`extracting the archive failed: ${output(untar)}`);
  for (const rel of WORKING_TREE_FILES) {
    const from = join(REPO_ROOT, rel);
    if (!existsSync(from)) return fail(`${from} is absent in the working tree`);
    mkdirSync(dirname(join(src, rel)), { recursive: true });
    cpSync(from, join(src, rel));
  }
  const pack = run("tar", ["-czf", install.tarball, "-C", join(tmp, "src"), "fusion-head"]);
  if (pack.status !== 0) return fail(`packing the tarball failed: ${output(pack)}`);

  // 2. The one PATH directory: node, the host tools, the two stubs.
  mkdirSync(install.path);
  symlinkSync(process.execPath, join(install.path, "node"));
  for (const tool of HOST_TOOLS) {
    const abs = findOnHostPath(tool);
    if (abs === null) return fail(`${tool} is not on this host's PATH; the installer needs it`);
    symlinkSync(abs, join(install.path, tool));
  }
  for (const tool of OPTIONAL_TOOLS) {
    const abs = findOnHostPath(tool);
    if (abs !== null) symlinkSync(abs, join(install.path, tool));
  }
  stub(install.path, "claude", "# presence is all install.sh checks\nexit 0");
  stub(
    install.path,
    "curl",
    [
      "# copies the local tarball to the -o target; the URL is ignored and no socket is opened",
      'out=""',
      'while [ $# -gt 0 ]; do case "$1" in -o) out="$2"; shift 2 ;; *) shift ;; esac; done',
      '[ -n "$out" ] || { echo "stub curl: no -o" >&2; exit 2; }',
      `cp ${JSON.stringify(install.tarball)} "$out"`,
    ].join("\n"),
  );

  // 3. The install, with nothing but that directory on PATH.
  const scratchTmp = join(tmp, "installer-tmp");
  mkdirSync(scratchTmp);
  const r = run("bash", [join(src, "install.sh")], {
    cwd: tmp,
    env: { PATH: install.path, HOME: join(tmp, "home-dir"), TMPDIR: scratchTmp, FUSION_HOME: install.home, FUSION_BIN: install.bin },
  });
  install.status = r.status;
  install.stdout = r.stdout;
  install.stderr = r.stderr;
}, 120_000);

afterAll(() => {
  if (install?.tmp !== undefined) rmSync(install.tmp, { recursive: true, force: true });
});

/** The environment the installed wrapper is run with: the isolated PATH and nothing of the test's own. */
const installedEnv = (extra: NodeJS.ProcessEnv = {}): NodeJS.ProcessEnv => ({ PATH: install.path, HOME: join(install.tmp, "home-dir"), ...extra });

/** The isolated PATH plus a second directory holding IDENTITY_TOOLS, built on first use. A tool absent from the host fails the case by name. */
function identityEnv(): NodeJS.ProcessEnv {
  const dir = join(install.tmp, "path-identity");
  if (!existsSync(dir)) {
    mkdirSync(dir);
    for (const tool of IDENTITY_TOOLS) {
      const abs = findOnHostPath(tool);
      if (abs === null) throw new Error(`${tool} is not on this host's PATH; bin/fusion-identity needs it`);
      symlinkSync(abs, join(dir, tool));
    }
  }
  return installedEnv({ PATH: `${install.path}${delimiter}${dir}` });
}

interface Project {
  root: string;
  /** Ids are counted per project and never random. */
  next: number;
}
interface Package {
  stem: string;
  path: string;
  id: string;
}

/**
 * A `git init` project under the scratch directory whose workbench holds the
 * setup marker and, unless `legacy`, the manifest of the installed fixture
 * workbench, and nothing else: the packages come from the kernel. `empty`
 * leaves the workbench an empty directory, marker and manifest both absent.
 */
function project(name: string, options: { legacy?: boolean; empty?: boolean } = {}): Project {
  const root = join(install.tmp, name);
  const workbench = join(root, "fusion-workbench");
  mkdirSync(workbench, { recursive: true });
  const fixture = join(install.home, "codec", "fixtures", "workbench");
  if (options.empty !== true) cpSync(join(fixture, ".fusion-setup"), join(workbench, ".fusion-setup"));
  if (options.legacy !== true && options.empty !== true) cpSync(join(fixture, "workbench.json"), join(workbench, "workbench.json"));
  for (const args of [["init", "-q"], ["config", "user.name", "Install Test"], ["config", "user.email", "install-test@example.invalid"]]) {
    const git = run("git", args, { cwd: root, env: identityEnv() });
    if (git.status !== 0) throw new Error(`git ${args.join(" ")} failed in ${root}: ${output(git)}`);
  }
  return { root, next: 1 };
}

const uuid = (p: Project): string => `f03a0005-0000-4000-8000-${String(p.next++).padStart(12, "0")}`;
const ACTOR = { actor: "user", person: null };

/** One request through the INSTALLED wrapper, the workbench found by its walk-up; anything but a result fails the case, naming the answer. */
function record(p: Project, request: Record<string, unknown>): Record<string, unknown> {
  const r = run(join(install.home, "bin", "fusion-record"), [], { cwd: p.root, input: JSON.stringify(request) + "\n", env: installedEnv() });
  const answer = r.status === 0 ? (JSON.parse(r.stdout) as { ok: boolean; result?: Record<string, unknown> }) : null;
  if (answer === null || answer.ok !== true || answer.result === undefined) throw new Error(`${String(request.op)} was not answered with a result (exit ${r.status}): ${r.stdout || r.stderr}`);
  return answer.result;
}

function createPackage(p: Project, stem: string): Package {
  const pkg: Package = { stem, path: `work-packages/${stem}/package.json`, id: uuid(p) };
  record(p, {
    op: "create",
    operation_id: uuid(p),
    id: pkg.id,
    kind: "package",
    filed_by: ACTOR,
    origin: { kind: "user-request", ref: null },
    scope: { container: null, store: "work-packages" },
    narrative: { path: `work-packages/${stem}/${stem}.md`, content: `# ${stem}\n\n## Directive\n\nA package the install test filed.\n` },
    payload: { domain: "code" },
  });
  return pkg;
}

/** A mutation of `pkg` at the revision it stands at. */
function mutate(p: Project, pkg: Package, op: string, fields: Record<string, unknown>): void {
  const { revision } = record(p, { op: "show", record: { path: pkg.path } });
  record(p, { op, operation_id: uuid(p), record: { path: pkg.path }, expected_revision: revision, actor: ACTOR, ...fields });
}

/** A helper of the installed copy, run in `cwd`. */
const helper = (name: string, cwd: string, env: NodeJS.ProcessEnv) => run(join(install.home, "bin", name), [], { cwd, env });

/** identityEnv plus a third directory holding SKILL_TOOLS, and the plugin root the skill blocks name. */
function skillEnv(extra: NodeJS.ProcessEnv = {}): NodeJS.ProcessEnv {
  const dir = join(install.tmp, "path-skill");
  if (!existsSync(dir)) {
    mkdirSync(dir);
    for (const tool of SKILL_TOOLS) {
      const abs = findOnHostPath(tool);
      if (abs === null) throw new Error(`${tool} is not on this host's PATH; a shipped skill block needs it`);
      symlinkSync(abs, join(dir, tool));
    }
  }
  const base = identityEnv();
  return { ...base, PATH: `${base.PATH}${delimiter}${dir}`, FUSION_PLUGIN_ROOT: install.home, ...extra };
}

/** The ```bash blocks of the section of an INSTALLED `skills/<skill>/SKILL.md` whose `## ` heading starts with `heading`, verbatim, and the section's text outside every fence. A `## ` line inside a fence (a template's) ends no section. A `# ` heading names the body's title section, which the first `## ` ends: help's one block stands there. */
function shippedSection(skill: string, heading: string): { blocks: string[]; prose: string } {
  const blocks: string[] = [];
  const prose: string[] = [];
  let inSection = false;
  let fence: string[] | null = null;
  for (const line of readFileSync(join(install.home, "skills", skill, "SKILL.md"), "utf-8").split("\n")) {
    if (fence !== null) {
      if (line !== "```") fence.push(line);
      else {
        if (inSection && fence[0] === "```bash") blocks.push(fence.slice(1).join("\n") + "\n");
        fence = null;
      }
    } else if (line.startsWith("```")) fence = [line];
    else if (line.startsWith("## ") || (heading.startsWith("# ") && line.startsWith("# "))) {
      if (inSection) break;
      inSection = line.startsWith(heading);
    } else if (inSection) prose.push(line);
  }
  if (!inSection) throw new Error(`skills/${skill}/SKILL.md has no section ${heading}`);
  return { blocks, prose: prose.join("\n") };
}

const shippedBlocks = (skill: string, heading: string): string[] => shippedSection(skill, heading).blocks;

/** A block with each placeholder replaced; a placeholder the block lacks, or one left over, fails the case by name. */
function fill(block: string, values: Record<string, string>): string {
  let out = block;
  for (const [placeholder, value] of Object.entries(values)) {
    if (!out.includes(placeholder)) throw new Error(`the shipped block no longer carries ${placeholder}:\n${block}`);
    out = out.replaceAll(placeholder, value);
  }
  const left = /<[A-Za-z][^<>\n]*>/.exec(out);
  if (left !== null) throw new Error(`the shipped block carries a placeholder this case does not fill, ${left[0]}:\n${block}`);
  return out;
}

/** The first `key=` value of KEY=value output. */
const kv = (out: string, key: string): string | undefined => out.split("\n").find((l) => l.startsWith(`${key}=`))?.slice(key.length + 1);

/** Every entry under `dir`, relative and sorted, a directory as `dir` and anything else by the digest of its bytes. */
function tree(dir: string): string[] {
  return (readdirSync(dir, { recursive: true }) as string[])
    .map((rel) => `${rel} ${lstatSync(join(dir, rel)).isDirectory() ? "dir" : createHash("sha256").update(readFileSync(join(dir, rel))).digest("hex")}`)
    .sort();
}

describe("install.sh from a tarball-shaped copy of the tree", () => {
  it("the preparation succeeded", () => {
    expect(install.failure, install.failure ?? "").toBeNull();
  });

  it("installs into FUSION_HOME with exit 0 and no warning about the codec bundle", () => {
    expect(install.failure).toBeNull();
    expect(install.status, `install.sh exited ${install.status}\nstdout:\n${install.stdout}\nstderr:\n${install.stderr}`).toBe(0);
    expect(install.stderr).not.toContain("fusion-record.js missing");
    expect(install.stderr).not.toContain("guard.js missing");
    expect(existsSync(join(install.home, ".claude-plugin", "plugin.json"))).toBe(true);
    expect(existsSync(join(install.bin, "fusion"))).toBe(true);
  });

  it("carries the codec: the bundle, the schemas, the contract, the fixtures; and the wrapper, executable", () => {
    expect(install.failure).toBeNull();
    for (const rel of ["codec/dist/fusion-record.js", "codec/schemas/protocol.schema.json", "codec/contract/transitions.json", "codec/fixtures/manifest.json", "codec/README.md", "bin/fusion-record", "bin/fusion-workbench-root"]) {
      expect(existsSync(join(install.home, rel)), `${rel} was not installed`).toBe(true);
    }
    expect(existsSync(join(install.home, "codec", "node_modules")), "codec/node_modules must never be installed").toBe(false);
    expect(existsSync(join(install.home, "hooks", "node_modules"))).toBe(false);
    const installedBundle = readFileSync(join(install.home, "codec", "dist", "fusion-record.js"));
    expect(installedBundle.equals(readFileSync(join(install.src, "codec", "dist", "fusion-record.js"))), "the installed bundle is not the archive's").toBe(true);
    const probe = run("test", ["-x", join(install.home, "bin", "fusion-record")]);
    expect(probe.status, "bin/fusion-record lost its executable bit in the copy").toBe(0);
  });

  it("the installed bin/fusion-record answers show on a scratch workbench beside it, with node the only runtime", () => {
    expect(install.failure).toBeNull();
    expect(install.status).toBe(0);
    const project = join(install.tmp, "project");
    const workbench = join(project, "fusion-workbench");
    mkdirSync(project);
    cpSync(FIXTURE, workbench, { recursive: true });
    const wrapper = join(install.home, "bin", "fusion-record");

    // An explicit workbench in the request.
    const explicit = run(wrapper, [], { cwd: install.tmp, input: JSON.stringify({ op: "show", workbench, record: { path: OPEN } }) + "\n", env: installedEnv() });
    expect(explicit.status, explicit.stderr).toBe(0);
    expect(explicit.stderr).toBe("");
    const answer = JSON.parse(explicit.stdout) as { ok: boolean; result?: { kind: string; revision: string; control: { status: string } } };
    expect(answer.ok, explicit.stdout).toBe(true);
    expect(answer.result?.kind).toBe("package");
    expect(answer.result?.control.status).toBe("open");
    expect(answer.result?.revision).toMatch(/^sha256:[0-9a-f]{64}$/);

    // The wrapper's walk-up from the working directory, through the installed bin/fusion-workbench-root.
    const walked = run(wrapper, [], { cwd: project, input: JSON.stringify({ op: "show", record: { path: OPEN } }) + "\n", env: installedEnv() });
    expect(walked.status, walked.stderr).toBe(0);
    expect(walked.stdout).toBe(explicit.stdout);
  });

  it("the installed bin/fusion-claimed-package names the package this checkout claimed, from JSON, and refuses a legacy workbench by name", () => {
    expect(install.failure).toBeNull();
    expect(install.status).toBe(0);
    const p = project("scope-project");
    const identity = helper("fusion-identity", p.root, identityEnv());
    expect(identity.status, identity.stderr).toBe(0);
    const checkout = /^CHECKOUT=([0-9a-f]{8})$/m.exec(identity.stdout)?.[1];
    expect(checkout, identity.stdout).toBeDefined();

    // Nothing filed yet: an empty answer, which is a real one.
    const none = helper("fusion-claimed-package", p.root, identityEnv());
    expect([none.status, none.stdout], none.stderr).toEqual([0, ""]);

    // Two claimed packages, one of them another checkout's.
    const other = checkout === "0badc0de" ? "0badc0df" : "0badc0de";
    const [theirs, ours] = ["260930-0900-held-elsewhere", "260930-0901-held-here"].map((stem) => createPackage(p, stem));
    mutate(p, theirs, "claim", { claim: { checkout_id: other, person: null, claimed_at: "2026-09-30T09:00:00Z" } });
    mutate(p, ours, "claim", { claim: { checkout_id: checkout, person: null, claimed_at: "2026-09-30T09:01:00Z" } });
    const one = helper("fusion-claimed-package", p.root, identityEnv());
    expect(one.status, one.stderr).toBe(0);
    expect(one.stdout).toBe(`PACKAGE=work-packages/${ours.stem}/${ours.stem}.md\nCONTAINER=work-packages/${ours.stem}\n`);

    const legacy = helper("fusion-claimed-package", project("scope-legacy", { legacy: true }).root, identityEnv());
    expect([legacy.status, legacy.stdout], legacy.stderr).toEqual([3, ""]);
    expect(legacy.stderr).toContain("is legacy");
  }, 60_000);

  it("the installed bin/fusion-work-order prints the order over the codec's edges, with node the only runtime, and refuses a legacy workbench by name", () => {
    expect(install.failure).toBeNull();
    expect(install.status).toBe(0);
    const p = project("order-project");
    const [first, second] = ["260930-0910-first", "260930-0911-second"].map((stem) => createPackage(p, stem));
    const { id } = record(p, { op: "inspect" });
    mutate(p, second, "set-dependencies", { depends_on: [{ target: { workbench_id: id, record_id: first.id }, condition: "terminal" }] });

    // The one PATH directory of the install: no git, no npm.
    const order = helper("fusion-work-order", p.root, installedEnv());
    expect(order.status, order.stderr).toBe(0);
    const value = (key: string) => order.stdout.split("\n").find((l) => l.startsWith(`${key}=`))?.slice(key.length + 1);
    expect(["items", "edges", "unmet-edges", "unresolved-edges", "cycles", "ready", "unreadable-head", "verdict"].map(value)).toEqual(["2", "1", "0", "0", "0", "1", "0", "acyclic"]);
    const rows = order.stdout.split("\n").filter((l) => l.startsWith("  ")).map((l) => l.trim().split(/\s+/).slice(3));
    expect(rows).toEqual([["ready", first.stem], ["blocked", second.stem]]);

    const legacy = helper("fusion-work-order", project("order-legacy", { legacy: true }).root, installedEnv());
    expect([legacy.status, legacy.stdout], legacy.stderr).toEqual([4, ""]);
    expect(legacy.stderr).toContain("is legacy");
  }, 60_000);

  it("the installed citation check, plan-size check, sweep and staging drift answer from JSON, with node the only runtime beside what bin/fusion-identity needs", () => {
    expect(install.failure).toBeNull();
    expect(install.status).toBe(0);
    const p = project("observers-project");
    const [alpha, beta] = ["260930-0920-alpha", "260930-0921-beta"].map((stem) => createPackage(p, stem));
    const workbench_id = record(p, { op: "inspect" }).id;
    mutate(p, beta, "set-dependencies", { depends_on: [{ target: { workbench_id, record_id: alpha.id }, condition: "terminal" }] });
    // A live plan of alpha's, adopted, citing alpha through a store segment: one violation the sweep would rewrite.
    const plan = { path: `work-packages/${alpha.stem}/plans/260930-0922-plan.md`, id: uuid(p) };
    record(p, { op: "create", operation_id: uuid(p), id: plan.id, kind: "plan", filed_by: ACTOR, origin: { kind: "package", ref: { workbench_id, record_id: alpha.id } }, scope: { container: `work-packages/${alpha.stem}`, store: "plans" }, narrative: { path: plan.path, content: `# Implementation Plan: x\n\nsee \`work-packages/${alpha.stem}/${alpha.stem}.md\`\n` }, payload: { state: "open", steps: [{ id: "s1", state: "open" }], criteria: [], acceptance: null } });
    const planBytes = readFileSync(join(p.root, "fusion-workbench", plan.path));
    mutate(p, alpha, "adopt-plan", { plan: { workbench_id, record_id: plan.id }, revision: `sha256:${createHash("sha256").update(planBytes).digest("hex")}` });
    // One artefact under two names: its file name, and the prefix a `.record.json` beside it would make ambiguous.
    writeFileSync(join(p.root, "CLAUDE.md"), "the plan `260930-0922-plan.md`, by prefix `260930-0922-plan`\n");
    const installed = (name: string, ...args: string[]) => run(join(install.home, "bin", name), args, { cwd: p.root, env: identityEnv() });
    const git = (...args: string[]) => run("git", args, { cwd: p.root, env: identityEnv() }).status;
    const value = (out: string, key: string) => out.split("\n").find((l) => l.startsWith(`${key}=`))?.slice(key.length + 1);

    const check = installed("fusion-citation-check");
    expect(check.status, check.stderr).toBe(0);
    expect(check.stdout.split("\n")[0]).toBe("format=json-control");
    // resolved: CLAUDE.md's two, and each brief's title naming its own package
    expect(["resolved", "dangling", "conflict", "store-prefixed", "edited-violations", "uuid-unresolved", "verdict"].map((k) => value(check.stdout, k))).toEqual(["4", "0", "0", "1", "1", "0", "violations"]);

    const size = installed("fusion-plan-size");
    expect(size.status, size.stderr).toBe(0);
    expect([size.stdout.split("\n")[0], value(size.stdout, "plans"), value(size.stdout, "unreadable")]).toEqual(["format=json-control", "1", "0"]);

    const sweep = installed("fusion-citation-sweep", "--dry-run");
    expect(sweep.status, sweep.stderr).toBe(0);
    const swept = sweep.stdout.trim().split("\n");
    // the adopted plan is bound by hash, so the sweep skips it and says how many citations it left (hooks/citation-sweep.ts, since ee1a4984)
    expect([swept[0], swept.filter((l) => l.startsWith("bound="))]).toEqual(["format=json-control", [`bound=fusion-workbench/${plan.path}  plan:fusion-workbench/${alpha.path}  skipped, 1 left as written`]]);

    // A pair half staged: alpha's brief edited and staged, its control file moved by a claim and not.
    expect([git("add", "-A"), git("commit", "-q", "-m", "filed")]).toEqual([0, 0]);
    writeFileSync(join(p.root, "fusion-workbench", `work-packages/${alpha.stem}/${alpha.stem}.md`), `# ${alpha.stem}\n\n## Directive\n\nRevised.\n`);
    mutate(p, alpha, "claim", { claim: { checkout_id: "0badc0de", person: null, claimed_at: "2026-09-30T09:20:00Z" } });
    expect(git("add", `fusion-workbench/work-packages/${alpha.stem}/${alpha.stem}.md`)).toBe(0);
    const drift = installed("fusion-staging-drift");
    expect(drift.status, drift.stderr).toBe(0);
    expect(value(drift.stdout, "unstaged")).toBe("1");
    expect(drift.stdout.split("\n").filter((l) => l.includes("PAIR-SPLIT"))).toEqual([expect.stringMatching(new RegExp(`^ {2}record\\s+ M ${alpha.path}  PAIR-SPLIT .*${alpha.stem}\\.md is staged`))]);
  }, 60_000);

  it("the installed bin/fusion-record initialises an empty workbench the two FJ03a helpers read, and refuses a v12 directory leaving it byte-identical", () => {
    expect(install.failure).toBeNull();
    expect(install.status).toBe(0);
    const p = project("initialize-project", { empty: true });
    const workbench = join(p.root, "fusion-workbench");
    expect(readdirSync(workbench)).toEqual([]);

    // initialize names its target; no marker stands yet for a walk-up to find.
    const request = { op: "initialize", workbench, operation_id: uuid(p), id: uuid(p) };
    const landed = record(p, request);
    const manifestBytes = readFileSync(join(workbench, "workbench.json"));
    expect(landed).toEqual({ operation_id: request.operation_id, id: request.id, path: "workbench.json", revision: `sha256:${createHash("sha256").update(manifestBytes).digest("hex")}` });
    expect(JSON.parse(manifestBytes.toString("utf-8"))).toEqual({ schema: "fusion.workbench/v1", id: request.id, required_features: ["json-control-v1"], migration: null, extensions: {} });

    // Setup's order: the marker after the manifest. From here the wrapper and the helpers find the workbench by walking up.
    cpSync(join(install.home, "codec", "fixtures", "workbench", ".fusion-setup"), join(workbench, ".fusion-setup"));
    const inspected = record(p, { op: "inspect" });
    expect([inspected.state, inspected.id, inspected.pending]).toEqual(["json-control", request.id, null]);

    const claimed = helper("fusion-claimed-package", p.root, identityEnv());
    expect([claimed.status, claimed.stdout], claimed.stderr).toEqual([0, ""]);
    const order = helper("fusion-work-order", p.root, installedEnv());
    expect(order.status, order.stderr).toBe(0);
    const value = (key: string) => order.stdout.split("\n").find((l) => l.startsWith(`${key}=`))?.slice(key.length + 1);
    expect([value("items"), value("edges"), value("verdict")]).toEqual(["0", "0", "empty"]);

    // A v12 workbench: the marker and one package's Markdown. Refused by name, every byte kept, no `.json-state/`.
    const v12 = project("initialize-v12", { empty: true });
    const v12Workbench = join(v12.root, "fusion-workbench");
    cpSync(join(install.home, "codec", "fixtures", "workbench", ".fusion-setup"), join(v12Workbench, ".fusion-setup"));
    const stem = "260930-0930-v12-package";
    mkdirSync(join(v12Workbench, "work-packages", stem), { recursive: true });
    writeFileSync(join(v12Workbench, "work-packages", stem, `${stem}.md`), `# ${stem}\n\n---\n**Domain:** code\n**Status:** open\n**Filed by:** user\n\n---\n\n## Directive\n\nA v12 package.\n`);
    const before = tree(v12Workbench);
    const refused = run(join(install.home, "bin", "fusion-record"), [], { cwd: v12.root, input: JSON.stringify({ op: "initialize", workbench: v12Workbench, operation_id: uuid(v12), id: uuid(v12) }) + "\n", env: installedEnv() });
    expect(refused.status, refused.stderr).toBe(0);
    const answer = JSON.parse(refused.stdout) as { ok: boolean; error?: { class: string; reason: string; detail: string } };
    expect([answer.ok, answer.error?.class, answer.error?.reason], refused.stdout).toEqual([false, "conflict", "target-not-empty"]);
    expect(answer.error?.detail).toContain(".fusion-setup, work-packages");
    expect(tree(v12Workbench)).toEqual(before);
    expect(existsSync(join(v12Workbench, ".json-state"))).toBe(false);
  }, 60_000);

  it("the shipped Setup, wp and discuss blocks run verbatim on the installed copy, and bin/fusion-write logs one record_change row per landed revision", () => {
    expect(install.failure).toBeNull();
    expect(install.status).toBe(0);
    const p = project("skills-project", { empty: true });
    const env = skillEnv();
    const block = (b: string, extra: NodeJS.ProcessEnv = {}, cwd = p.root) => run("bash", ["-c", b], { cwd, env: { ...env, ...extra } });
    const write = (args: string[], cwd = p.root) => run(join(install.home, "bin", "fusion-write"), args, { cwd, env });
    const log = join(p.root, "fusion-workbench", "orchestrator-events.jsonl");
    const rows = () => (existsSync(log) ? readFileSync(log, "utf-8").split("\n").filter((l) => l.length > 0).map((l) => JSON.parse(l) as Record<string, unknown>).filter((r) => r.event === "record_change") : []);
    /** Each landed call, with the `change` its rows carry. */
    const landed: { op: string; out: string; change: unknown }[] = [];
    const wrote = (op: string, out: string, change: unknown) => landed.push({ op, out, change });

    // Setup's Step 0, every block of it in order (pwd, the probe, initialize, the stores, the marker), twice.
    const setup = shippedBlocks("setup", "## Step 0 —");
    expect(setup.length).toBe(5);
    const [first, again] = [0, 1].map(() => setup.map((b) => block(fill(b, {}))));
    for (const r of [...first, ...again]) expect(r.status, r.stderr).toBe(0);
    expect([first[1].stdout, kv(first[2].stdout, "result"), kv(first[2].stdout, "exit"), kv(first[4].stdout, "marker")], first[2].stderr).toEqual(["OLD=0\n", "initialized", "0", "written"]);
    const workbenchId = kv(first[2].stdout, "workbench_id");
    expect(workbenchId).toMatch(/^[0-9a-f-]{36}$/);
    expect([kv(again[2].stdout, "result"), kv(again[2].stdout, "workbench_id"), kv(again[2].stdout, "exit"), kv(again[4].stdout, "marker")]).toEqual(["reused", workbenchId, "0", "unchanged"]);
    expect(rows()).toEqual([]);

    // wp: the gate and the resolver, then the filing block over the record the prose has written first.
    const [wpGate, ...wpRest] = shippedBlocks("wp", "## Step 0 —");
    expect(wpRest).toEqual([]);
    const gated = block(wpGate);
    expect(gated.status, gated.stderr).toBe(0);
    expect(gated.stdout.split("\n")[0]).toBe('"state":"json-control"');
    const WORKBENCH = kv(gated.stdout, "WORKBENCH")!;
    const OUT_PACKAGES = kv(gated.stdout, "OUT_PACKAGES")!;
    const stem = "261001-1000-install-test-package";
    const pkg = `${OUT_PACKAGES}/${stem}/package.json`;
    mkdirSync(join(WORKBENCH, OUT_PACKAGES, stem), { recursive: true });
    writeFileSync(join(WORKBENCH, OUT_PACKAGES, stem, `${stem}.md`), `# Install test package\n\n## Directive\n\nA package the shipped wp block filed.\n`);
    const wpJson = shippedBlocks("wp", "## On a JSON-controlled workbench");
    expect(wpJson.length).toBe(2);
    const filed = block(fill(wpJson[0], { "<YYMMDD-HHMM>-<topic>": stem, "<code|data>": "code" }), { WORKBENCH, OUT_PACKAGES });
    expect([kv(filed.stdout, "result"), kv(filed.stdout, "path"), kv(filed.stdout, "exit")], filed.stderr).toEqual(["landed", pkg, "0"]);
    wrote("create", filed.stdout, { created: "open" });

    // claim by this checkout, which bin/fusion-claimed-package then names.
    const claimed = write(["claim", "--record", pkg, "--actor", "user"]);
    expect([claimed.status, kv(claimed.stdout, "result")], claimed.stderr).toEqual([0, "landed"]);
    wrote("claim", claimed.stdout, { from: "open", to: "claimed" });
    const checkout = readFileSync(join(WORKBENCH, ".checkout-id"), "utf-8").trim();
    const scope = helper("fusion-claimed-package", p.root, identityEnv());
    expect([scope.status, scope.stdout], scope.stderr).toEqual([0, `PACKAGE=${OUT_PACKAGES}/${stem}/${stem}.md\nCONTAINER=${OUT_PACKAGES}/${stem}\n`]);

    // A second checkout, a copy of the project holding another identifier, is refused the release and changes nothing.
    const second = join(install.tmp, "skills-project-second");
    cpSync(p.root, second, { recursive: true });
    writeFileSync(join(second, "fusion-workbench", ".checkout-id"), `${checkout === "0badc0de" ? "0badc0df" : "0badc0de"}\n`);
    const secondBefore = tree(join(second, "fusion-workbench"));
    const foreign = write(["release", "--record", pkg, "--reason", "not mine to release", "--actor", "user"], second);
    expect([foreign.status, foreign.stdout], foreign.stderr).toEqual([5, ""]);
    expect(foreign.stderr).toContain(`claimed by checkout ${checkout}`);
    expect(tree(join(second, "fusion-workbench"))).toEqual(secondBefore);

    // release by the owner; the scope helper then names nothing.
    const released = write(["release", "--record", pkg, "--reason", "handed back", "--actor", "user"]);
    expect([released.status, kv(released.stdout, "result")], released.stderr).toEqual([0, "landed"]);
    wrote("release", released.stdout, { from: "claimed", to: "open" });
    expect(helper("fusion-claimed-package", p.root, identityEnv()).stdout).toBe("");

    // A reviewer's evidence over a report, bound to the project's HEAD tree.
    const report = `${OUT_PACKAGES}/${stem}/reviews/261001-1010-review.md`;
    mkdirSync(dirname(join(WORKBENCH, report)), { recursive: true });
    writeFileSync(join(WORKBENCH, report), "# Review\n\nAccepted.\n");
    const git = (...args: string[]) => run("git", args, { cwd: p.root, env: identityEnv() }).status;
    expect([git("add", "-A"), git("commit", "-q", "-m", "filed")]).toEqual([0, 0]);
    const evidence = write(["evidence", "--record", pkg, "--report", report, "--verdict", "accept", "--actor", "reviewer"]);
    expect([evidence.status, kv(evidence.stdout, "result")], evidence.stderr).toEqual([0, "landed"]);
    wrote("create", evidence.stdout, { created_kind: "evidence" });

    // discuss: its roots, the begin block over the record the prose has written, then the close block.
    const [roots, ...rootsRest] = shippedBlocks("discuss", "## Step 1 —");
    expect(rootsRest).toEqual([]);
    const resolved = block(roots);
    expect(resolved.status, resolved.stderr).toBe(0);
    expect(resolved.stdout.split("\n")[1]).toBe('"state":"json-control"');
    const OUT_DISCUSSION = kv(resolved.stdout, "OUT_DISCUSSION")!;
    const begin = shippedBlocks("discuss", "## Step 4 —");
    expect(begin.length).toBe(2);
    const stamped = block(begin[0]);
    expect([stamped.status, kv(stamped.stdout, "PERSON"), kv(stamped.stdout, "CHECKOUT"), kv(stamped.stdout, "domain")], stamped.stderr).toEqual([0, "Install Test <install-test@example.invalid>", checkout, "code"]);
    const N = `${OUT_DISCUSSION}/261001-1020-install-test-discussion.md`;
    mkdirSync(join(WORKBENCH, OUT_DISCUSSION), { recursive: true });
    writeFileSync(join(WORKBENCH, N), "# Install test discussion\n\n---\n**Rounds:** 0\n**Outcome:** still running\n\n---\n\n## Question\n\nDoes the shipped block run?\n");
    const begun = block(fill(begin[1], { "<your agent name, or claude>": "claude" }), { WORKBENCH, OUT_DISCUSSION, N });
    expect([kv(begun.stdout, "result"), kv(begun.stdout, "exit")], begun.stderr).toEqual(["landed", "0"]);
    wrote("create", begun.stdout, { created: "open" });
    const discussion = kv(begun.stdout, "path")!;
    writeFileSync(join(WORKBENCH, N), "# Install test discussion\n\n---\n**Rounds:** 1\n**Outcome:** converged\n\n---\n\n## Question\n\nDoes the shipped block run?\n\n## Recommendation\n\nIt does; this binds nothing.\n");
    const [close, ...closeRest] = shippedBlocks("discuss", "## Step 8 —");
    expect(closeRest).toEqual([]);
    const closed = block(fill(close, { "<its path= line>": discussion, "<the outcome>": "converged", "<as at Step 4>": "claude" }));
    expect([kv(closed.stdout, "result"), kv(closed.stdout, "exit")], closed.stderr).toEqual(["landed", "0"]);
    wrote("transition", closed.stdout, { from: "open", to: "closed" });

    // Exactly one row per landed revision, by key, in order, naming this checkout and person.
    const expected = landed.flatMap(({ op, out, change }) => {
      const lines = out.split("\n");
      const paths = lines.filter((l) => l.startsWith("path=")).map((l) => l.slice(5));
      const revisions = lines.filter((l) => l.startsWith("revision=")).map((l) => l.slice(9));
      expect(paths.length).toBe(revisions.length);
      return paths.map((path, i) => ({ op, key: `${workbenchId} ${kv(out, "operation_id")} ${path} ${revisions[i]}`, change, checkout, person: "Install Test <install-test@example.invalid>" }));
    });
    expect(expected.length).toBe(6);
    const logged = () => rows().map((r) => ({ op: r.op, key: `${String(r.workbench_id)} ${String(r.operation_id)} ${String(r.path)} ${String(r.revision)}`, change: r.change, checkout: r.checkout, person: r.person }));
    expect(logged()).toEqual(expected);

    // The re-send of the close, twice: the stored answer, logged already, and not one byte more in the log.
    const logBytes = readFileSync(log);
    for (let i = 0; i < 2; i++) {
      const resent = write(["transition", "--record", discussion, "--to", "closed", "--reason", "converged", "--actor", "claude", "--operation-id", kv(closed.stdout, "operation_id")!, "--expected-revision", kv(begun.stdout, "revision")!]);
      expect([resent.status, kv(resent.stdout, "result"), kv(resent.stdout, "operation_id"), kv(resent.stdout, "revision"), kv(resent.stdout, "event")], resent.stderr).toEqual([0, "landed", kv(closed.stdout, "operation_id"), kv(closed.stdout, "revision"), "logged"]);
      expect(readFileSync(log).equals(logBytes)).toBe(true);
    }
    expect(record(p, { op: "validate" }).valid).toBe(true);

    // archive (archive revision step 13): a closed issue, a done package, a closed issue a live package references, and a done package holding the report and evidence record the live package has attached.
    const md = (rel: string, text: string) => {
      mkdirSync(dirname(join(WORKBENCH, rel)), { recursive: true });
      writeFileSync(join(WORKBENCH, rel), text);
      return rel;
    };
    const ok = (r: ReturnType<typeof run>) => {
      expect([r.status, kv(r.stdout, "result")], r.stderr).toEqual([0, "landed"]);
      return r.stdout;
    };
    const closedIssue = (name: string) => {
      const i = kv(ok(write(["create", "--kind", "issue", "--narrative-file", md(`shared/issues/${name}.md`, `# ${name}\n`), "--origin", "user-request", "--actor", "user"])), "path")!;
      ok(write(["transition", "--record", i, "--to", "closed", "--reason", "rejected", "--disposition", JSON.stringify({ kind: "rejected", reason_ref: null }), "--actor", "user"]));
      return i;
    };
    const donePackage = (name: string, report: string) => {
      const pkgPath = kv(ok(write(["create", "--kind", "package", "--narrative-file", md(`work-packages/${name}/${name}.md`, `# ${name}\n\n## Directive\n\nFinished.\n`), "--origin", "user-request", "--domain", "code", "--actor", "user"])), "path")!;
      md(report, "# Review\n\nAccepted.\n");
      expect([git("add", "-A"), git("commit", "-q", "-m", name)]).toEqual([0, 0]);
      const ev = ok(write(["evidence", "--record", pkgPath, "--report", report, "--verdict", "accept", "--actor", "reviewer"])).split("\n").find((l) => l.startsWith("path=") && l.endsWith(".evidence.json"))!.slice(5);
      ok(write(["attach-evidence", "--record", pkgPath, "--evidence", ev, "--actor", "user"]));
      ok(write(["claim", "--record", pkgPath, "--actor", "user"]));
      ok(write(["transition", "--record", pkgPath, "--to", "done", "--reason", "finished", "--outcome", JSON.stringify({ class: "completed", reason: "finished", evidence: [] }), "--actor", "user"]));
      return { pkgPath, ev };
    };
    const pair = closedIssue("261001-1030-terminal-pair");
    const bound = closedIssue("261001-1031-referenced-issue");
    const [D, E] = ["261001-1032-done-package", "261001-1033-bound-package"];
    donePackage(D, `work-packages/${D}/reviews/261001-1034-review.md`);
    donePackage(E, `work-packages/${E}/reviews/261001-1035-review.md`);
    const workbench_id = record(p, { op: "inspect" }).id;
    const L = `work-packages/261001-1036-live/package.json`;
    record(p, { op: "create", operation_id: uuid(p), id: uuid(p), kind: "package", filed_by: ACTOR, origin: { kind: "user-request", ref: null }, scope: { container: null, store: "work-packages" }, narrative: { path: L.replace("package.json", "261001-1036-live.md"), content: "# Live\n" }, payload: { domain: "code", references: [{ workbench_id, record_id: (record(p, { op: "show", record: { path: bound } }).control as { id: string }).id }] } });
    md(`work-packages/${E}/reviews/261001-1037-live-review.md`, "# Review of the live package\n");
    expect([git("add", "-A"), git("commit", "-q", "-m", "live review")]).toEqual([0, 0]);
    const attached = ok(write(["evidence", "--record", L, "--report", `work-packages/${E}/reviews/261001-1037-live-review.md`, "--verdict", "accept", "--actor", "reviewer"])).split("\n").find((l) => l.startsWith("path=") && l.endsWith(".evidence.json"))!.slice(5);
    ok(write(["attach-evidence", "--record", L, "--evidence", attached, "--actor", "user"]));

    // The shipped blocks, verbatim: Step 1's gate, then the three of `## On a JSON-controlled workbench`.
    const [archiveGate] = shippedBlocks("archive", "## Step 1 —");
    expect(block(archiveGate).stdout.split("\n")[0]).toBe('"state":"json-control"');
    const json = shippedBlocks("archive", "## On a JSON-controlled workbench");
    expect(json.length).toBe(3);
    const [STAMP, SLUG] = ["261001-1040", "safe-cleanup-tier-1"];
    const archiveEnv = { WORKBENCH, STAMP, SLUG, TMPDIR: join(install.tmp, "skills-project-tmp") };
    mkdirSync(archiveEnv.TMPDIR);
    const selected = block(json[0], archiveEnv);
    expect([selected.status, selected.stdout.split("\n").filter((l) => l.length > 0).sort()], selected.stderr).toEqual([0, [...[pair, bound].map((c) => c.replace(".record.json", ".md")), `work-packages/${D}`, `work-packages/${E}`].map((r) => `${WORKBENCH}/${r}`).sort()]);
    const kept = join(archiveEnv.TMPDIR, "kept");
    const surveyed = block(`${json[1]}printf '%s' "$KEEP" > ${JSON.stringify(kept)}\n`, { ...archiveEnv, KEEP: selected.stdout });
    expect([surveyed.status, readFileSync(kept, "utf-8")], surveyed.stderr).toEqual([0, ""]);
    expect(surveyed.stdout.split("\n").filter((l) => l.length > 0).sort()).toEqual(
      [
        "survey exit=0",
        `candidate=pair\t${pair}`,
        `candidate=package\twork-packages/${D}`,
        `held=pair\t${bound}\tbinding\t${L}\t/references/0\t${bound}`,
        `held=package\twork-packages/${E}\tbinding\t${L}\t/evidence/0/ref\t${attached}`,
      ].sort(),
    );
    const moved = block(json[2], archiveEnv);
    expect([moved.status, moved.stdout.split("\n").filter((l) => l.startsWith("moved=") || l.startsWith("result=") || l.startsWith("move exit="))], moved.stderr).toEqual([0, [`moved=pair\t${pair}\tarchive/${STAMP}-${SLUG}/${pair}`, `moved=package\twork-packages/${D}\tarchive/${STAMP}-${SLUG}/work-packages/${D}`, "result=moved", "move exit=0"]]);
    for (const [rel, here] of [[pair, false], [pair.replace(".record.json", ".md"), false], [`work-packages/${D}`, false], [bound, true], [`work-packages/${E}/package.json`, true], [attached, true]] as const) {
      expect([rel, existsSync(join(WORKBENCH, rel)), existsSync(join(WORKBENCH, "archive", `${STAMP}-${SLUG}`, rel))]).toEqual([rel, here, !here]);
    }
    expect(record(p, { op: "validate" }).valid).toBe(true);

    // A natural-language run naming the two reserved JSON surfaces: refused by name, both in place, the forum entry kept for Step 7's mv.
    const forum = md("shared/forum/261001-1037-note.md", "# A note\n");
    const nl = block(`${json[1]}printf '%s' "$KEEP" > ${JSON.stringify(kept)}\n`, { ...archiveEnv, KEEP: [`${WORKBENCH}/workbench.json`, `${WORKBENCH}/.json-state/`, `${WORKBENCH}/${forum}`].join("\n") });
    expect([nl.status, nl.stdout, readFileSync(kept, "utf-8")], nl.stderr).toEqual([0, "  refused (safety filter 1): workbench.json\n  refused (safety filter 1): .json-state/\n", `${WORKBENCH}/${forum}\n`]);
    expect([existsSync(join(WORKBENCH, "workbench.json")), existsSync(join(WORKBENCH, ".json-state"))]).toEqual([true, true]);

    // /fusion:check's fence line: nothing unfenced, the fence while one stands, `unreadable` for a fence file that does not read.
    const fenceLine = shippedBlocks("check", "## concurrency —").at(-1)!;
    expect(block(fenceLine).stdout).toBe("");
    const fence = uuid(p);
    record(p, { op: "maintenance", operation_id: fence, action: "begin" });
    expect(block(fenceLine).stdout).toMatch(new RegExp(`^fence="maintenance":\\{"operation_id":"${fence}","since":"[^"]+"\\}\\n$`));
    record(p, { op: "maintenance", operation_id: uuid(p), action: "end", fence });
    mkdirSync(join(WORKBENCH, ".json-state", "maintenance.json"));
    expect(block(fenceLine).stdout).toBe("fence=unreadable\n");
    rmSync(join(WORKBENCH, ".json-state", "maintenance.json"), { recursive: true });
    expect(block(fenceLine).stdout).toBe("");
  }, 180_000);

  it("the shipped wp, discuss and archive gates read a legacy workbench as legacy, write nothing, and their prose stops there by name, pointing at /fusion:migrate", () => {
    expect(install.failure).toBeNull();
    expect(install.status).toBe(0);
    // A v12 workbench: the marker and one package's Markdown, no workbench.json.
    const p = project("gates-legacy", { legacy: true });
    const workbench = join(p.root, "fusion-workbench");
    const stem = "261005-0900-v12-package";
    mkdirSync(join(workbench, "work-packages", stem), { recursive: true });
    writeFileSync(join(workbench, "work-packages", stem, `${stem}.md`), `# ${stem}\n\n---\n**Domain:** code\n**Status:** open\n**Filed by:** user\n\n---\n\n## Directive\n\nA v12 package.\n`);
    // `.checkout-id` is bin/fusion-identity's cache, written by any first helper call: written here, so what follows compares records only.
    expect(helper("fusion-identity", p.root, identityEnv()).status).toBe(0);
    const before = tree(p.root);
    // The skill, its gate's section, and which stdout line is the state line (discuss prints the workbench root first).
    for (const [skill, heading, at] of [["wp", "## Step 0 —", 0], ["discuss", "## Step 1 —", 1], ["archive", "## Step 1 —", 0]] as const) {
      const { blocks: [gate], prose } = shippedSection(skill, heading);
      const r = run("bash", ["-c", gate], { cwd: p.root, env: skillEnv() });
      expect([skill, r.stdout.split("\n")[at]], r.stderr).toEqual([skill, '"state":"legacy"']);
      expect([skill, tree(p.root)]).toEqual([skill, before]);
      const refusal = prose.split(/(?<=\.)\s+/).find((s) => s.startsWith('`"state":"legacy"` stops here'));
      expect([skill, refusal]).toEqual([skill, expect.stringMatching(/^`"state":"legacy"` stops here, before anything (is written|moves): tell the user the workbench is legacy .* run `\/fusion:migrate`\.$/)]);
    }
  }, 60_000);

  it("the installed bin/fusion-archive holds a referenced issue and archives a terminal package, after which the store reads clean and the helpers name nothing archived", () => {
    expect(install.failure).toBeNull();
    expect(install.status).toBe(0);
    const p = project("archive-project", { empty: true });
    const env = skillEnv();
    const write = (...args: string[]) => run(join(install.home, "bin", "fusion-write"), args, { cwd: p.root, env });
    const archive = (...args: string[]) => run(join(install.home, "bin", "fusion-archive"), args, { cwd: p.root, env });
    const landed = (r: ReturnType<typeof run>) => {
      expect([r.status, kv(r.stdout, "result")], r.stderr).toEqual([0, "landed"]);
      return r.stdout;
    };
    for (const b of shippedBlocks("setup", "## Step 0 —")) expect(run("bash", ["-c", fill(b, {})], { cwd: p.root, env }).status).toBe(0);
    const WORKBENCH = join(p.root, "fusion-workbench");
    const workbench_id = record(p, { op: "inspect" }).id as string;
    const narrative = (rel: string, text: string) => {
      mkdirSync(dirname(join(WORKBENCH, rel)), { recursive: true });
      writeFileSync(join(WORKBENCH, rel), text);
      return rel;
    };

    // A terminal issue in shared/.
    const issueOut = landed(write("create", "--kind", "issue", "--narrative-file", narrative("shared/issues/261001-1100-install-test-issue.md", "# An issue\n\nRejected.\n"), "--origin", "user-request", "--actor", "user"));
    const issue = kv(issueOut, "path")!;
    landed(write("transition", "--record", issue, "--to", "closed", "--reason", "rejected", "--disposition", JSON.stringify({ kind: "rejected", reason_ref: null }), "--actor", "user"));
    const issueId = (record(p, { op: "show", record: { path: issue } }).control as { id: string }).id;

    // A terminal package with a review and its evidence, all in its container.
    const done = "261001-1101-install-test-done";
    const donePkg = kv(landed(write("create", "--kind", "package", "--narrative-file", narrative(`work-packages/${done}/${done}.md`, "# Done\n\n## Directive\n\nFinished.\n"), "--origin", "user-request", "--domain", "code", "--actor", "user")), "path")!;
    const report = narrative(`work-packages/${done}/reviews/261001-1102-review.md`, "# Review\n\nAccepted.\n");
    const git = (...args: string[]) => run("git", args, { cwd: p.root, env: identityEnv() }).status;
    expect([git("add", "-A"), git("commit", "-q", "-m", "filed")]).toEqual([0, 0]);
    const evidence = landed(write("evidence", "--record", donePkg, "--report", report, "--verdict", "accept", "--actor", "reviewer")).split("\n").find((l) => l.startsWith("path=") && l.endsWith(".evidence.json"))!.slice(5);
    landed(write("attach-evidence", "--record", donePkg, "--evidence", evidence, "--actor", "user"));
    landed(write("claim", "--record", donePkg, "--actor", "user"));
    landed(write("transition", "--record", donePkg, "--to", "done", "--reason", "finished", "--outcome", JSON.stringify({ class: "completed", reason: "finished", evidence: [] }), "--actor", "user"));

    // A live package referencing the issue. bin/fusion-write has no flag that writes a package's references, so this create goes through the installed bin/fusion-record.
    const live = "261001-1103-install-test-live";
    const livePkg = `work-packages/${live}/package.json`;
    record(p, { op: "create", operation_id: uuid(p), id: uuid(p), kind: "package", filed_by: ACTOR, origin: { kind: "user-request", ref: null }, scope: { container: null, store: "work-packages" }, narrative: { path: `work-packages/${live}/${live}.md`, content: `# Live\n\n## Directive\n\nFollows \`${done}.md\`.\n` }, payload: { domain: "code", references: [{ workbench_id, record_id: issueId }] } });

    // survey: the issue is held by the live package's binding, the live package by its state, the terminal package is offered.
    const candidates = join(install.tmp, "archive-candidates.txt");
    writeFileSync(candidates, [`work-packages/${done}`, issue, `work-packages/${live}`].join("\n") + "\n");
    const surveyed = archive("survey", "--candidates", candidates);
    expect(surveyed.status, surveyed.stderr).toBe(0);
    expect(kv(surveyed.stdout, "workbench_id")).toBe(workbench_id);
    expect(surveyed.stdout.split("\n").filter((l) => /^(candidate|held|refused)=/.test(l))).toEqual([
      `candidate=package\twork-packages/${done}`,
      `held=pair\t${issue}\tbinding\t${livePkg}\t/references/0\t${issue}`,
      `held=package\twork-packages/${live}\tlive\t${livePkg}\t-\topen`,
    ]);

    // move: the container leaves whole for archive/<into>/, the fence taken and ended.
    const surveyFile = join(install.tmp, "archive-survey.txt");
    writeFileSync(surveyFile, surveyed.stdout);
    const into = "261001-1104-install-test";
    const moved = archive("move", "--survey", surveyFile, "--into", into);
    expect(moved.status, moved.stderr).toBe(0);
    expect([moved.stdout.split("\n").filter((l) => l.startsWith("moved=")), kv(moved.stdout, "result")]).toEqual([[`moved=package\twork-packages/${done}\tarchive/${into}/work-packages/${done}`], "moved"]);
    const archived = [`${done}.md`, "package.json", "reviews/261001-1102-review.md", evidence.slice(`work-packages/${done}/`.length)].map((f) => `work-packages/${done}/${f}`);
    expect(archived.map((f) => [existsSync(join(WORKBENCH, f)), existsSync(join(WORKBENCH, "archive", into, f))])).toEqual(archived.map(() => [false, true]));

    // The store without it: valid, every reference resolved, no fence standing.
    expect(record(p, { op: "validate" }).valid).toBe(true);
    const reconciled = record(p, { op: "reconcile" }) as { records: unknown[]; references: { path: string; at: string; status: string; target?: string }[] };
    expect([reconciled.records, reconciled.references.filter((r) => r.status !== "resolved")]).toEqual([[], []]);
    expect(reconciled.references).toContainEqual(expect.objectContaining({ path: livePkg, at: "/references/0", status: "resolved", target: issue }));
    expect(record(p, { op: "inspect" }).maintenance).toBeNull();

    // A transition carrying a field foreign to the package, sent raw: refused, the record unchanged.
    const before = readFileSync(join(WORKBENCH, livePkg));
    const { revision } = record(p, { op: "show", record: { path: livePkg } });
    const foreign = run(join(install.home, "bin", "fusion-record"), [], { cwd: p.root, input: JSON.stringify({ op: "transition", operation_id: uuid(p), record: { path: livePkg }, expected_revision: revision, actor: ACTOR, to: "paused", reason: "r", payload: { disposition: null } }) + "\n", env: installedEnv() });
    expect(foreign.status, foreign.stderr).toBe(0);
    const refusal = JSON.parse(foreign.stdout) as { ok: boolean; error?: { class: string; reason: string } };
    expect([refusal.ok, refusal.error?.class, refusal.error?.reason], foreign.stdout).toEqual([false, "schema-invalid", "payload-field-not-admitted"]);
    expect(readFileSync(join(WORKBENCH, livePkg)).equals(before)).toBe(true);

    // The installed readers answer, and none names the archived package: nothing claimed, the live package the one item, the brief's basename citation of the archived package still resolving.
    const out: Record<string, string> = {};
    for (const [name, args, helperEnv] of [["fusion-claimed-package", [], identityEnv()], ["fusion-work-order", [], installedEnv()], ["fusion-citation-check", [], identityEnv()], ["fusion-citation-sweep", ["--dry-run"], identityEnv()]] as const) {
      const r = run(join(install.home, "bin", name), [...args], { cwd: p.root, env: helperEnv });
      expect(r.status, `${name}: ${r.stderr}`).toBe(0);
      expect(r.stdout, name).not.toContain(done);
      expect(r.stdout, name).not.toContain("archive/");
      out[name] = r.stdout;
    }
    expect(out["fusion-claimed-package"]).toBe("");
    expect([kv(out["fusion-work-order"], "items"), out["fusion-work-order"].split("\n").filter((l) => l.startsWith("  ")).map((l) => l.trim().split(/\s+/).slice(3))]).toEqual(["1", [["ready", live]]]);
    expect(["resolved", "dangling", "verdict"].map((k) => kv(out["fusion-citation-check"], k))).toEqual(["1", "0", "clean"]);
  }, 120_000);

  it("the installed bin/fusion-write takes a claim over from an absent checkout, twice in a row and around a release and an ordinary claim, with no Prior present", () => {
    expect(install.failure).toBeNull();
    expect(install.status).toBe(0);
    const p = project("takeover-project", { empty: true });
    const env = skillEnv();
    for (const b of shippedBlocks("setup", "## Step 0 —")) expect(run("bash", ["-c", fill(b, {})], { cwd: p.root, env }).status).toBe(0);
    expect([...env.PATH!.split(delimiter), env.HOME!].flatMap((d) => (existsSync(d) ? readdirSync(d) : [])).filter((n) => /prior/i.test(n))).toEqual([]);
    const WORKBENCH = join(p.root, "fusion-workbench");
    const workbench_id = record(p, { op: "inspect" }).id as string;
    const as = (checkout: string) => writeFileSync(join(WORKBENCH, ".checkout-id"), `${checkout}\n`);
    const write = (...args: string[]) => run(join(install.home, "bin", "fusion-write"), args, { cwd: p.root, env });
    const landed = (r: ReturnType<typeof run>) => (expect([r.status, kv(r.stdout, "result")], r.stderr).toEqual([0, "landed"]), r.stdout);
    const file = (rel: string, text: string) => (mkdirSync(dirname(join(WORKBENCH, rel)), { recursive: true }), writeFileSync(join(WORKBENCH, rel), text), rel);
    /** A package, and the decision in its container holding the user's word: its id is what --source cites. */
    const filed = (stem: string) => {
      const pkg = kv(landed(write("create", "--kind", "package", "--narrative-file", file(`work-packages/${stem}/${stem}.md`, `# ${stem}\n`), "--origin", "user-request", "--domain", "code", "--actor", "user")), "path")!;
      const word = kv(landed(write("create", "--kind", "decision", "--narrative-file", file(`work-packages/${stem}/decisions/${stem}-word.md`, "# Take over\n\nThe user: take it over, the former checkout is gone.\n"), "--origin", pkg, "--actor", "user")), "path")!;
      return { pkg, ref: { workbench_id, record_id: (record(p, { op: "show", record: { path: word } }).control as { id: string }).id } };
    };
    const take = (pkg: string, from: string, source: object) => write("claim", "--record", pkg, "--take-over-from", from, "--source", JSON.stringify(source), "--actor", "orchestrator");
    const history = (pkg: string) => (((record(p, { op: "show", record: { path: pkg } }).control as { provenance: { claim_transfers?: { previous_claim: { checkout_id: string }; claim: { checkout_id: string } }[] } }).provenance.claim_transfers ?? []).map((t) => `${t.previous_claim.checkout_id}>${t.claim.checkout_id}`));

    // One: claimed by deadbeef, which is gone; a user-word source; a non-holder's release exits 5; the new holder releases.
    const one = filed("261009-1600-one");
    as("deadbeef"); landed(write("claim", "--record", one.pkg, "--actor", "user"));
    as("c0ffee01"); landed(take(one.pkg, "deadbeef", { kind: "user-word", ref: one.ref }));
    as("0badc0de");
    const foreign = write("release", "--record", one.pkg, "--reason", "not mine", "--actor", "user");
    expect([foreign.status, foreign.stderr], foreign.stdout).toEqual([5, expect.stringContaining("claimed by checkout c0ffee01")]);
    as("c0ffee01"); landed(write("release", "--record", one.pkg, "--reason", "handed back", "--actor", "user"));
    expect([(record(p, { op: "show", record: { path: one.pkg } }).control as { status: string }).status, history(one.pkg)]).toEqual(["open", ["deadbeef>c0ffee01"]]);

    // Two: A to B to C, each on its own word.
    const two = filed("261009-1601-two");
    as("a0a0a0a0"); landed(write("claim", "--record", two.pkg, "--actor", "user"));
    as("b0b0b0b0"); landed(take(two.pkg, "a0a0a0a0", two.ref));
    as("c0c0c0c0"); landed(take(two.pkg, "b0b0b0b0", two.ref));
    // Three: A to B, B releases, C claims as usual, C to D; the second entry starts at C.
    const three = filed("261009-1602-three");
    as("a0a0a0a0"); landed(write("claim", "--record", three.pkg, "--actor", "user"));
    as("b0b0b0b0"); landed(take(three.pkg, "a0a0a0a0", three.ref)); landed(write("release", "--record", three.pkg, "--reason", "r", "--actor", "user"));
    as("c0c0c0c0"); landed(write("claim", "--record", three.pkg, "--actor", "user"));
    as("d0d0d0d0"); landed(take(three.pkg, "c0c0c0c0", three.ref));
    expect([history(two.pkg), history(three.pkg)]).toEqual([["a0a0a0a0>b0b0b0b0", "b0b0b0b0>c0c0c0c0"], ["a0a0a0a0>b0b0b0b0", "c0c0c0c0>d0d0d0d0"]]);

    // The rows name both holders; the store validates, and reconcile resolves every transfer source.
    const rows = readFileSync(join(WORKBENCH, "orchestrator-events.jsonl"), "utf-8").split("\n").filter((l) => l.includes('"record_change"')).map((l) => JSON.parse(l) as { op: string; change: Record<string, unknown> });
    expect(rows.filter((r) => "previous_checkout_id" in r.change).map((r) => r.change)).toEqual([["deadbeef", "c0ffee01"], ["a0a0a0a0", "b0b0b0b0"], ["b0b0b0b0", "c0c0c0c0"], ["a0a0a0a0", "b0b0b0b0"], ["c0c0c0c0", "d0d0d0d0"]].map(([a, b]) => ({ from: "claimed", to: "claimed", previous_checkout_id: a, checkout_id: b })));
    expect(record(p, { op: "validate" }).valid).toBe(true);
    const sites = (record(p, { op: "reconcile" }).references as { at: string; status: string }[]).filter((r) => r.at.startsWith("/provenance/claim_transfers/"));
    expect([sites.length, sites.every((r) => r.status === "resolved")]).toEqual([5, true]);
  }, 120_000);

  it("the installed copy renames a v11-named workbench with the shipped block, migrates it without a repair in three chunks, reads it back, claims, resumes a kill after chunk 2, rolls back and restores the backup, with no Prior present", () => {
    expect(install.failure).toBeNull();
    expect(install.status).toBe(0);
    const FIX = join(install.home, "codec", "fixtures", "legacy-v12");
    const OPEN_PKG = "work-packages/260901-0900-tokenizer-handles-unicode/package.json";
    const CLOSURE = "work-packages/260903-1200-streaming-input/plans/260903-1230_c_plan-streaming-input-first-cut";
    const version = (JSON.parse(readFileSync(join(install.home, ".claude-plugin", "plugin.json"), "utf-8")) as { version: string }).version;
    type Twin = Project & { wb: string; env: NodeJS.ProcessEnv };
    const lines = (out: string, key: string) => out.split("\n").filter((l) => l.startsWith(`${key}=`));
    /** Every file but `.json-state/`, which restore-backup keeps. */
    const plain = (wb: string) => tree(wb).filter((l) => !l.startsWith(".json-state"));

    /** A v11-named twin of the installed fixture with thirty more live issues, committed, the untracked issue copied in after; HOME its own. */
    const twin = (name: string): Twin => {
      const root = join(install.tmp, name);
      const wb = join(root, "fusion-workbench");
      cpSync(join(FIX, "workbench"), wb, { recursive: true, verbatimSymlinks: true });
      writeFileSync(join(wb, ".fusion-setup"), '{"setup_at":"t"}\n');
      for (let i = 10; i < 40; i++) writeFileSync(join(wb, `shared/issues/260907-10${i}_o_extra-issue-${i}.md`), `# Extra issue ${i}\n\n**Filed by:** user\n\nBody.\n`);
      for (const dir of ["shared", ...readdirSync(join(wb, "work-packages")).map((d) => `work-packages/${d}`)]) if (existsSync(join(wb, dir, "plans"))) renameSync(join(wb, dir, "plans"), join(wb, dir, "planning"));
      renameSync(join(wb, "work-packages"), join(wb, "circles"));
      const env = skillEnv({ HOME: join(root, "home") });
      mkdirSync(env.HOME!);
      // The plugin and Node only: three variables, and nothing on PATH or in HOME that names Prior.
      expect(Object.keys(env).sort()).toEqual(["FUSION_PLUGIN_ROOT", "HOME", "PATH"]);
      expect([...env.PATH!.split(delimiter), env.HOME!].flatMap((d) => readdirSync(d)).filter((n) => /prior/i.test(n))).toEqual([]);
      for (const args of [["init", "-q"], ["config", "user.name", "Install Test"], ["config", "user.email", "install-test@example.invalid"], ["add", "-A"], ["commit", "-qm", "v11 fixture"]]) expect(run("git", args, { cwd: root, env }).status).toBe(0);
      cpSync(join(FIX, "untracked", "shared", "issues"), join(wb, "shared", "issues"), { recursive: true });
      return { root, next: 1, wb, env };
    };
    const migrate = (t: Twin, ...args: string[]) => run(join(install.home, "bin", "fusion-migrate"), args, { cwd: t.root, env: t.env });

    /** /fusion:migrate's Steps 1, 2 and 4 as shipped: the guard, the survey, the rename block. */
    const rename = (t: Twin): string[] => {
      const [locate] = shippedBlocks("migrate", "## Step 1 —");
      const sh = (b: string) => run("bash", ["-c", `${fill(locate, {})}cd "$ROOT"\n${b}`], { cwd: t.root, env: t.env });
      const [guard, survey] = shippedBlocks("migrate", "## Step 2 —");
      const g = sh(guard);
      expect([g.status, g.stdout], g.stderr).toEqual([0, `INSTALLED=${version}\nREADS_V12=yes\n`]);
      const s = sh(survey);
      expect([s.status, ...["FOUND", "LEGACY", "DIRTY", "UNKNOWN", "COLLISIONS", "MODE"].map((k) => kv(s.stdout, k))], s.stdout + s.stderr).toEqual([0, "1", "0", "0", "0", "0", "git"]);
      const [apply, ...rest] = shippedBlocks("migrate", "## Step 4 —");
      expect(rest).toEqual([]);
      const moved = sh(fill(apply, {}));
      expect([moved.status, moved.stdout.split("\n").at(-2)], moved.stderr).toEqual([0, expect.stringMatching(/^moved=\d+ mv-fallbacks=0 collisions=0 left=0 mode=git$/)]);
      expect(["circles", "shared/planning", "work-packages", "shared/plans"].map((d) => existsSync(join(t.wb, d)))).toEqual([false, false, true, true]);
      return plain(t.wb);
    };

    /** Every blocking finding through `repair --list` and `--apply`, each answer the test's: status paused, actor user, person nobody, else the last choice. The migration derives, carries or defaults what the fixture lacks, so none is owed. */
    const repairAll = (t: Twin): number => {
      for (let i = 0; i < 12; i++) {
        const list = migrate(t, "repair", "--list");
        expect(list.status, list.stderr).toBe(0);
        const id = kv(list.stdout, "finding")?.split("\t")[0];
        if (id === undefined) {
          expect(kv(list.stdout, "blocking")).toBe("0");
          return i;
        }
        expect(lines(list.stdout, "unrepairable")).toEqual([]);
        const values = list.stdout.split("\n").filter((l) => l.startsWith(`ask=${id}\t`)).map((l) => l.split("\t")).flatMap(([, key, , , choices]) => ["--value", `${key}=${key === "status" ? "paused" : key === "actor" ? "user" : key === "person" ? "" : choices.split("|").pop()}`]);
        const applied = migrate(t, "repair", "--apply", id, ...values, "--consent");
        expect([applied.status, kv(applied.stdout, "logged")], applied.stderr).toEqual([0, String(i + 1)]);
      }
      throw new Error("the repairs did not converge");
    };

    // The first twin: renamed, migrated in three chunks with no repair.
    const a = twin("migrate-v11-a");
    rename(a);
    expect(repairAll(a)).toBe(0);
    const closureText = readFileSync(join(a.wb, `${CLOSURE}.md`));
    const ran = migrate(a, "run");
    expect([ran.status, kv(ran.stdout, "result"), lines(ran.stdout, "applied")], ran.stderr).toEqual([0, "json-control", ["applied=1", "applied=2", "applied=3"]]);
    expect(kv(ran.stdout, "planned")).toMatch(/\t3 chunks$/);
    expect(existsSync(join(a.wb, "workbench.json"))).toBe(true);

    // §8.3.7: one open and one terminal record, read back through the installed wrapper and readers.
    const open = record(a, { op: "show", record: { path: OPEN_PKG } }) as { kind: string; control: { status: string; provenance: { source: string } } };
    expect([open.kind, open.control.status, open.control.provenance.source]).toEqual(["package", "open", "imported"]);
    // The closure plan's filer was never recorded: the actor is carried as unknown, the person git's first add, followed through the rename pass's staged `git mv`.
    const closure = record(a, { op: "show", record: { path: `${CLOSURE}.record.json` } }) as { kind: string; control: { filed_by: unknown; provenance: { source: string; legacy_fields: { derived?: Record<string, unknown> } }; control: { state: string } } };
    expect([closure.kind, closure.control.control.state, closure.control.provenance.source, closure.control.filed_by]).toEqual(["plan", "closed", "legacy-terminal", { actor: "legacy-unknown", person: "Install Test <install-test@example.invalid>" }]);
    const fixtureCommit = run("git", ["rev-parse", "HEAD"], { cwd: a.root, env: a.env }).stdout.trim();
    expect(closure.control.provenance.legacy_fields.derived).toMatchObject({ "/filed_by/actor": { rule: "unknown" }, "/filed_by/person": { rule: "git-first-add", evidence: fixtureCommit } });
    expect(readFileSync(join(a.wb, `${CLOSURE}.md`)).equals(closureText)).toBe(true);
    const listed = (record(a, { op: "list" }).records as { path: string }[]).map((r) => r.path);
    expect(listed).toEqual(expect.arrayContaining([OPEN_PKG, `${CLOSURE}.record.json`]));
    for (const reader of [["fusion-claimed-package"], ["fusion-work-order"], ["fusion-citation-check"], ["fusion-citation-sweep", "--dry-run"]]) {
      const r = run(join(install.home, "bin", reader[0]), reader.slice(1), { cwd: a.root, env: a.env });
      expect(r.status, `${reader.join(" ")}: ${r.stderr}`).toBe(0);
    }

    // bin/fusion-write claims the open package, which the scope helper then names; a second run sends nothing.
    const claimed = run(join(install.home, "bin", "fusion-write"), ["claim", "--record", OPEN_PKG, "--actor", "user"], { cwd: a.root, env: a.env });
    expect([claimed.status, kv(claimed.stdout, "result")], claimed.stderr).toEqual([0, "landed"]);
    const stem = OPEN_PKG.split("/")[1];
    expect(run(join(install.home, "bin", "fusion-claimed-package"), [], { cwd: a.root, env: a.env }).stdout).toBe(`PACKAGE=work-packages/${stem}/${stem}.md\nCONTAINER=work-packages/${stem}\n`);
    const again = migrate(a, "run");
    expect([again.status, kv(again.stdout, "result")], again.stderr).toEqual([0, "no-op"]);

    // The second twin: its run dies after chunk 2 in a copy of the install whose bundle discards chunk 2's answer once the real one stored it.
    const b = twin("migrate-v11-b");
    const renamed = rename(b);
    expect(repairAll(b)).toBe(0);
    const killHome = join(install.tmp, "home-kill");
    cpSync(install.home, killHome, { recursive: true, verbatimSymlinks: true });
    mkdirSync(join(killHome, "real", "dist"), { recursive: true });
    renameSync(join(killHome, "codec", "dist", "fusion-record.js"), join(killHome, "real", "dist", "fusion-record.js"));
    cpSync(join(killHome, "codec", "package.json"), join(killHome, "real", "package.json"));
    writeFileSync(
      join(killHome, "codec", "dist", "fusion-record.js"),
      [
        'import { spawnSync } from "node:child_process"; import { readFileSync } from "node:fs"; import { fileURLToPath } from "node:url";',
        "const input = readFileSync(0), q = JSON.parse(input);",
        'const r = spawnSync(process.execPath, [fileURLToPath(new URL("../../real/dist/fusion-record.js", import.meta.url))], { input });',
        'if (q.phase === "apply" && q.chunk === 2) process.exit(9);',
        "process.stdout.write(r.stdout); process.exit(r.status ?? 1);",
      ].join("\n") + "\n",
    );
    const killed = run(join(killHome, "bin", "fusion-migrate"), ["run"], { cwd: b.root, env: b.env });
    expect([killed.status, killed.stderr], killed.stdout).toEqual([7, expect.stringContaining("apply chunk 2")]);
    const status = migrate(b, "status");
    expect(["state", "chunks", "verified", "done"].map((k) => kv(status.stdout, k)), status.stderr).toEqual(["legacy", "2/3", "no", "false"]);
    const resumed = migrate(b, "resume");
    expect([resumed.status, kv(resumed.stdout, "result"), lines(resumed.stdout, "applied")], resumed.stderr).toEqual([0, "json-control", ["applied=3"]]);

    // A full rollback after activation, then the backup `run` took back: the tree as the rename left it.
    const back = migrate(b, "rollback");
    expect([back.status, kv(back.stdout, "result"), lines(back.stdout, "rolled-back-chunk")], back.stderr).toEqual([0, "legacy", ["rolled-back-chunk=3", "rolled-back-chunk=2", "rolled-back-chunk=1", "rolled-back-chunk=0"]]);
    expect([existsSync(join(b.wb, "workbench.json")), readFileSync(join(b.wb, ".fusion-setup"), "utf-8")]).toEqual([false, '{"setup_at":"t"}\n']);
    const restored = migrate(b, "restore-backup", "--consent");
    expect([restored.status, kv(restored.stdout, "result")], restored.stderr).toEqual([0, "restored"]);
    expect(plain(b.wb)).toEqual(renamed);
  }, 300_000);

  it("the installed bin/fusion-migrate refuses survey with node absent from PATH, and reads and writes nothing", () => {
    expect(install.failure).toBeNull();
    expect(install.status).toBe(0);
    const root = join(install.tmp, "migrate-no-node");
    const wb = join(root, "fusion-workbench");
    cpSync(join(install.home, "codec", "fixtures", "legacy-v12", "workbench"), wb, { recursive: true, verbatimSymlinks: true });
    writeFileSync(join(wb, ".fusion-setup"), '{"setup_at":"t"}\n');
    const home = join(root, "home");
    mkdirSync(home);
    // The install's PATH directory, every entry but node.
    const noNode = join(install.tmp, "path-no-node");
    mkdirSync(noNode);
    for (const name of readdirSync(install.path)) if (name !== "node") symlinkSync(join(install.path, name), join(noNode, name));
    const want = (JSON.parse(readFileSync(join(install.home, "codec", "package.json"), "utf-8")) as { engines: { node: string } }).engines.node.replace(">=", "");
    const before = tree(wb);
    const r = run(join(install.home, "bin", "fusion-migrate"), ["survey"], { cwd: root, env: { PATH: noNode, HOME: home } });
    expect([r.status, r.stdout, r.stderr]).toEqual([4, "", `fusion-migrate: Node ${want} or later is required and \`node\` is not on PATH. Nothing was read or written.\n`]);
    expect([tree(wb), readdirSync(home)]).toEqual([before, []]);
  });

  it("the installed launcher exports CLAUDE_CODE_TMPDIR and TMPDIR as ~/.fusion-tmp/<checkout-id> inside a set-up project, sets neither outside one, and names no fixed system temp path", () => {
    expect(install.failure).toBeNull();
    expect(install.status).toBe(0);
    const launcher = join(install.bin, "fusion");
    for (const [name, text] of [["install.sh", readFileSync(join(install.src, "install.sh"), "utf-8")], ["the launcher", readFileSync(launcher, "utf-8")]]) {
      // The launcher embeds the install's own paths, which lie under /tmp here.
      const hits = text.split(install.tmp).join("<install>").split("\n").filter((l) => l.includes("/tmp"));
      expect(hits, `${name} names a fixed temp path`).toEqual([]);
    }
    // A claude stub ahead of the install's own, printing what the launcher handed it.
    const stubDir = join(install.tmp, "path-claude-env");
    mkdirSync(stubDir);
    stub(stubDir, "claude", ['printf \'CLAUDE_CODE_TMPDIR=%s\\n\' "${CLAUDE_CODE_TMPDIR-<unset>}"', 'printf \'TMPDIR=%s\\n\' "${TMPDIR-<unset>}"', 'printf \'FUSION_PLUGIN_ROOT=%s\\n\' "${FUSION_PLUGIN_ROOT-<unset>}"'].join("\n"));
    const home = join(install.tmp, "home-launcher");
    mkdirSync(home);
    const base = identityEnv();
    const env = (extra: NodeJS.ProcessEnv) => ({ ...base, PATH: `${stubDir}${delimiter}${base.PATH}`, HOME: home, ...extra });
    const launch = (cwd: string, extra: NodeJS.ProcessEnv) => run(launcher, ["-p", "x"], { cwd, env: env(extra) });

    // Outside a fusion project: nothing exported, the inherited TMPDIR untouched, no ~/.fusion-tmp made.
    const outside = join(install.tmp, "launcher-outside");
    mkdirSync(outside);
    const out = launch(outside, { TMPDIR: "/inherited/" });
    expect([out.status, kv(out.stdout, "CLAUDE_CODE_TMPDIR"), kv(out.stdout, "TMPDIR"), kv(out.stdout, "FUSION_PLUGIN_ROOT")], out.stderr).toEqual([0, "<unset>", "/inherited/", install.home]);
    const bare = launch(outside, {});
    expect([bare.status, kv(bare.stdout, "CLAUDE_CODE_TMPDIR"), kv(bare.stdout, "TMPDIR"), bare.stderr]).toEqual([0, "<unset>", "<unset>", ""]);
    expect(existsSync(join(home, ".fusion-tmp"))).toBe(false);

    // Inside a set-up project, from a subdirectory: both name the checkout's directory, over inherited values.
    const p = project("launcher-project");
    const sub = join(p.root, "src", "deep");
    mkdirSync(sub, { recursive: true });
    const inside = launch(sub, { TMPDIR: "/inherited/", CLAUDE_CODE_TMPDIR: "/inherited" });
    expect(inside.status, inside.stderr).toBe(0);
    const id = readFileSync(join(p.root, "fusion-workbench", ".checkout-id"), "utf-8").trim();
    expect(id).toMatch(/^[0-9a-f]{8}$/);
    const dir = join(home, ".fusion-tmp", id);
    expect([kv(inside.stdout, "CLAUDE_CODE_TMPDIR"), kv(inside.stdout, "TMPDIR"), kv(inside.stdout, "FUSION_PLUGIN_ROOT")]).toEqual([dir, `${dir}/`, install.home]);
    expect(lstatSync(dir).isDirectory()).toBe(true);

    // The mint notice reaches the terminal: on the first start, not on the next, and again after the id is swept.
    const minted = (r: { stderr: string }) => r.stderr.split("\n").filter((l) => l.startsWith("fusion-identity: minted "));
    expect(minted(inside)).toEqual([expect.stringContaining(`minted ${id},`)]);
    const again = launch(sub, {});
    expect([again.status, again.stderr]).toEqual([0, ""]);
    rmSync(join(p.root, "fusion-workbench", ".checkout-id"));
    const reminted = launch(sub, {});
    const id2 = readFileSync(join(p.root, "fusion-workbench", ".checkout-id"), "utf-8").trim();
    expect([reminted.status, id2 === id, minted(reminted)], reminted.stderr).toEqual([0, false, [expect.stringContaining(`minted ${id2},`)]]);
  });

  it("the installer warns, in the guard.js words, when the source carries no codec bundle", () => {
    expect(install.failure).toBeNull();
    // A second source without the bundle, packed into the tarball the stub curl serves.
    const bare = join(install.tmp, "bare", "fusion-head");
    mkdirSync(dirname(bare), { recursive: true });
    cpSync(install.src, bare, { recursive: true });
    rmSync(join(bare, "codec", "dist"), { recursive: true, force: true });
    const pack = run("tar", ["-czf", install.tarball, "-C", dirname(bare), "fusion-head"]);
    expect(pack.status, output(pack)).toBe(0);
    const home = join(install.tmp, "home-bare");
    const r = run("bash", [join(install.src, "install.sh")], { cwd: install.tmp, env: { ...installedEnv(), TMPDIR: join(install.tmp, "installer-tmp"), FUSION_HOME: home, FUSION_BIN: join(install.tmp, "bin-bare") } });
    expect(r.status, r.stderr).toBe(0);
    expect(r.stderr).toContain("codec/dist/fusion-record.js missing — bin/fusion-record will not run.");
    const wrapper = run(join(home, "bin", "fusion-record"), [], { input: JSON.stringify({ op: "inspect" }) + "\n", env: installedEnv() });
    expect(wrapper.status).toBe(3);
    expect(wrapper.stdout).toBe("");
  });
});

// ---------------------------------------------------------------------------
// The tenth case group (plan 261007-1836 step 6, issue 261005-1018): the skill
// blocks no case above ran, each lifted by its heading out of the INSTALLED
// `skills/*/SKILL.md` and run by `bash` verbatim, a placeholder filled and
// nothing else changed. A resolver value a body tells the model to write in
// literally (`$WORKBENCH`, `$OUT_MEMO`, `$CO`) is passed as the environment
// variable of that name, as the wp and archive cases above pass theirs. Each
// case starts from a project Setup's own Step 0 blocks initialised. Help's
// block stands under the body's `# ` title, before the first `## `, and is
// lifted by that title (`shippedSection`). Reconcile's Step 3 block prints
// only `changed=`, so the file a transition moved is named by the helper's
// `changed-files`, the list behind that line.
// ---------------------------------------------------------------------------

describe("the shipped reconcile, cadence, check gitignore, migrate Step 7 and help blocks, verbatim on a JSON workbench", () => {
  /** A project Setup's Step 0 initialised, git identity set, nothing committed. */
  function setUp(name: string): Project & { wb: string } {
    const p = project(name, { empty: true });
    for (const b of shippedBlocks("setup", "## Step 0 —")) {
      const r = run("bash", ["-c", fill(b, {})], { cwd: p.root, env: skillEnv() });
      expect(r.status, r.stderr).toBe(0);
    }
    return { ...p, wb: join(p.root, "fusion-workbench") };
  }
  const git = (cwd: string, ...args: string[]) => run("git", args, { cwd, env: identityEnv() });
  const committed = (cwd: string, message: string) => expect([git(cwd, "add", "-A").status, git(cwd, "commit", "-q", "-m", message).status]).toEqual([0, 0]);
  const write = (cwd: string, ...args: string[]) => {
    const r = run(join(install.home, "bin", "fusion-write"), args, { cwd, env: skillEnv() });
    expect([r.status, kv(r.stdout, "result")], r.stderr).toEqual([0, "landed"]);
    return r.stdout;
  };
  /** An open issue filed through bin/fusion-write over a narrative written first; its control path. */
  const fileIssue = (p: { root: string; wb: string }, stem: string): string => {
    mkdirSync(join(p.wb, "shared", "issues"), { recursive: true });
    writeFileSync(join(p.wb, "shared", "issues", `${stem}.md`), `# ${stem}\n\nAn issue the install test filed.\n`);
    return kv(write(p.root, "create", "--kind", "issue", "--narrative-file", `shared/issues/${stem}.md`, "--origin", "user-request", "--actor", "user"), "path")!;
  };
  const closeIssue = (p: { root: string }, path: string) => write(p.root, "transition", "--record", path, "--to", "closed", "--reason", "rejected", "--disposition", JSON.stringify({ kind: "rejected", reason_ref: null }), "--actor", "user");

  it("/fusion:reconcile: Step 1 finds the root from below and halts without one, Step 2 reads the domain and the mark, Step 3 sees a transition, Step 4 sets HEAD", () => {
    expect(install.failure).toBeNull();
    expect(install.status).toBe(0);
    const p = setUp("reconcile-project");
    const env = skillEnv();
    const one = (heading: string): string[] => shippedBlocks("reconcile", heading);
    const [locate, ...r1] = one("## Step 1 —");
    const [domainBlock, markRead, ...r2] = one("## Step 2 —");
    const [changed, ...r3] = one("## Step 3 —");
    const [markSet, ...r4] = one("## Step 4 —");
    expect([r1, r2, r3, r4]).toEqual([[], [], [], []]);
    // Every later block runs after Step 1's cd, from a directory below the root, as one shell.
    const below = join(p.root, "src", "deep");
    mkdirSync(below, { recursive: true });
    const sh = (b: string) => run("bash", ["-c", `${locate}${b}`], { cwd: below, env });

    const located = run("bash", ["-c", `${locate}pwd\n`], { cwd: below, env });
    expect([located.status, located.stdout], located.stderr).toEqual([0, `${realpathSync(p.root)}\n`]);
    const nowhere = join(install.tmp, "reconcile-no-workbench");
    mkdirSync(nowhere);
    const halted = run("bash", ["-c", locate], { cwd: nowhere, env });
    expect([halted.status, halted.stdout]).toEqual([1, `No fusion workbench above ${realpathSync(nowhere)}. Run /fusion:setup first.\n`]);

    // Step 2: the domain defaulted with no event log, then read from a hook-written session_start row; no mark held.
    const defaulted = sh(domainBlock);
    expect([defaulted.status, defaulted.stdout], defaulted.stderr).toEqual([0, "domain=code\nsource=default\n"]);
    writeFileSync(join(p.wb, "orchestrator-events.jsonl"), `${JSON.stringify({ ts: "2026-10-07T10:00:00Z", event: "session_start", writer: "session-start-hook", domain: "data" })}\n`);
    const read = sh(domainBlock);
    expect([read.status, read.stdout], read.stderr).toEqual([0, "domain=data\nsource=event-log\n"]);
    const noMark = sh(markRead);
    expect([noMark.status, noMark.stdout], noMark.stderr).toEqual([1, ""]);

    // Step 3 without a mark is unknown, which dispatches.
    const issue = fileIssue(p, "261007-1900-reconcile-issue");
    writeFileSync(join(p.root, ".gitignore"), "fusion-workbench/.checkout-id\nfusion-workbench/.cadence-anchors\n");
    committed(p.root, "filed");
    expect(sh(changed).stdout).toBe("changed=unknown\n");

    // Step 4 sets HEAD; Step 2 then reads it back, and Step 3 proves nothing moved.
    const head = git(p.root, "rev-parse", "HEAD").stdout.trim();
    const set = sh(markSet);
    expect([set.status, set.stdout], set.stderr).toEqual([0, ""]);
    expect(readFileSync(join(p.wb, ".cadence-anchors"), "utf-8")).toBe(`last_reconcile_commit=${head}\n`);
    expect([sh(markRead).status, sh(markRead).stdout]).toEqual([0, `${head}\n`]);
    expect(sh(changed).stdout).toBe("changed=no\n");

    // A transition, uncommitted, moves the issue's control file alone: Step 3 says yes, and the list behind it names that `.record.json`.
    closeIssue(p, issue);
    expect(sh(changed).stdout).toBe("changed=yes\n");
    const files = run(join(install.home, "bin", "fusion-cadence-anchor"), ["changed-files", "last_reconcile_commit"], { cwd: p.root, env });
    expect([files.status, files.stdout], files.stderr).toEqual([0, `fusion-workbench/${issue}\n`]);
    expect(issue).toMatch(/\.record\.json$/);
  }, 60_000);

  it("/fusion:cadence ## Process: the resolver, identity, window, scan, week-check and digest-directory blocks", () => {
    expect(install.failure).toBeNull();
    expect(install.status).toBe(0);
    const p = setUp("cadence-project");
    const blocks = shippedBlocks("cadence", "## Process");
    expect(blocks.length).toBe(6);
    const [paths, identity, window, scan, weeks, digestDir] = blocks;
    const sh = (b: string, extra: NodeJS.ProcessEnv = {}) => run("bash", ["-c", b], { cwd: p.root, env: { ...skillEnv(), ...extra } });

    // 0. The resolver names the three keys the body reads.
    const resolved = sh(paths);
    expect([resolved.status, resolved.stdout], resolved.stderr).toEqual([0, `WORKBENCH=${realpathSync(p.wb)}\nOUT_MEMO=shared/memos\nSCAN_HISTORY=shared/history\n`]);
    const keys = { WORKBENCH: kv(resolved.stdout, "WORKBENCH")!, OUT_MEMO: "shared/memos", SCAN_HISTORY: "shared/history" };

    // 1. This checkout: CHECKOUT= from the identity helper, an unregistered checkout prints no alias, then the local date.
    const CO = readFileSync(join(p.wb, ".checkout-id"), "utf-8").trim();
    const who = sh(identity, { CO });
    expect(who.status, who.stderr).toBe(0);
    expect([kv(who.stdout, "CHECKOUT"), kv(who.stdout, "alias"), who.stdout.trimEnd().split("\n").at(-1)]).toEqual([CO, undefined, expect.stringMatching(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/)]);

    // 2. The windows, with no log and then over a log whose newest day is the high-water mark.
    const windowLine = /^today=(\d{4}-\d{2}-\d{2}) week_start=(\d{4}-\d{2}-\d{2}) yday_start=(\d{4}-\d{2}-\d{2}) weekend=(yes \(Fri–Sun\)|no) since=(\S+)\n$/;
    const first = sh(window, { CO });
    expect(first.status, first.stderr).toBe(0);
    const [, today, weekStart, ydayStart, weekend, since] = windowLine.exec(first.stdout) ?? [];
    expect(since, first.stdout).toBe("none");
    const days = (from: string, to: string) => (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000;
    const monday = new Date(`${today}T00:00:00Z`).getUTCDay() === 1;
    expect([days(weekStart, today), days(ydayStart, today), weekend]).toEqual([7, monday ? 3 : 1, monday ? "yes (Fri–Sun)" : "no"]);
    const log = join(p.root, `activity-log-${CO}.md`);
    writeFileSync(log, "# Activity Log\n\n## Daily Log\n\n## 2026-09-28 (Mon) [9-10]\n\n## 2026-10-01 (Thu) [9-12]\n");
    expect(windowLine.exec(sh(window, { CO }).stdout)?.[5]).toBe("2026-10-01");

    // 3b. The scan: every narrative outside the four excluded paths, by `ls -l -T`, which GNU ls rejects (the block's own stated limit).
    const issue = fileIssue(p, "261007-1910-cadence-issue");
    for (const rel of ["archive/261001-0900-old/a.md", "stashes/s.md", "stilwerk/notes.md", ".migration-v2-backup/b.md", "shared/memos/notes.md", "work-packages/261007-1911-wp/plans/p.md"]) {
      mkdirSync(dirname(join(p.wb, rel)), { recursive: true });
      writeFileSync(join(p.wb, rel), "# x\n");
    }
    // The block prints the find's `ls` lines, then the event log's `record_change` rows, each after its local date; each half is read apart.
    const changeLine = /^(\d{4}-\d{2}-\d{2}) (\{.*)$/;
    const scanned = (r: ReturnType<typeof run>) => {
      expect(r.status, `the scan block exited ${r.status} on ${platform()} ${release()}; its comment says GNU ls rejects \`-T\`: ${r.stderr}`).toBe(0);
      const lines = r.stdout.split("\n").filter((l) => l.length > 0);
      return {
        files: lines.filter((l) => !changeLine.test(l)).map((l) => l.slice(l.indexOf(`${keys.WORKBENCH}/`) + keys.WORKBENCH.length + 1)).sort(),
        changes: lines.flatMap((l) => {
          const m = changeLine.exec(l);
          return m ? [{ local: m[1], ...(JSON.parse(m[2]) as { ts: string; op: string; path: string; change: unknown }) }] : [];
        }),
      };
    };
    const narrative = issue.replace(".record.json", ".md");
    // The issue's `create` row is the filing the find already lists, so it is not listed a second time.
    expect(scanned(sh(scan, keys))).toEqual({ files: [narrative, "shared/memos/notes.md", "work-packages/261007-1911-wp/plans/p.md"], changes: [] });
    const emptyKey = sh(scan, { ...keys, OUT_MEMO: "" });
    expect([emptyKey.status, emptyKey.stdout, emptyKey.stderr]).toEqual([1, "", "fusion bug: cadence resolver key empty or unset: OUT_MEMO\n"]);

    // A transition-only change after the mark: the control file moves, the narrative does not, so the find lists nothing,
    // and the state change reaches the scan as the event log's `record_change` row, dated today (issue 261007-1852).
    const old = new Date("2020-01-01T00:00:00Z");
    for (const rel of (readdirSync(p.wb, { recursive: true }) as string[]).filter((f) => f.endsWith(".md"))) utimesSync(join(p.wb, rel), old, old);
    const controlBefore = readFileSync(join(p.wb, issue));
    const narrativeBefore = readFileSync(join(p.wb, narrative));
    closeIssue(p, issue);
    expect([readFileSync(join(p.wb, issue)).equals(controlBefore), readFileSync(join(p.wb, narrative)).equals(narrativeBefore)]).toEqual([false, true]);
    // The row's `ts` is UTC and `$SINCE` is a local date, so the block dates and bounds the row by its local date (issue 261009-1037).
    // Three zones, so no hour of the run can hide the conversion: east of UTC by 14 hours and west by 11, one of the two always
    // falls on another day than UTC; each zone's expected date is computed from the row's own `ts`, never from the clock.
    const [row] = scanned(sh(scan, { ...keys, SINCE: "", TZ: "UTC" })).changes;
    const at = new Date(/Z$|[+-]\d\d:\d\d$/.test(row.ts) ? row.ts : `${row.ts}Z`);
    const localIn = (timeZone: string) => {
      const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(at).map((x) => [x.type, x.value]));
      return `${parts.year}-${parts.month}-${parts.day}`;
    };
    const dayAfter = (d: string) => new Date(Date.parse(`${d}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
    const zones = ["UTC", "Pacific/Kiritimati", "Pacific/Pago_Pago"];
    expect(zones.slice(1).some((z) => localIn(z) !== localIn("UTC")), `no zone's date differs from UTC's for ts ${row.ts}`).toBe(true);
    for (const TZ of zones) {
      const local = localIn(TZ);
      const afterTransition = scanned(sh(scan, { ...keys, SINCE: local, TZ }));
      expect(afterTransition.files).toEqual([]);
      expect(afterTransition.changes.map((c) => [c.local, c.op, c.path, c.change]), TZ).toEqual([[local, "transition", issue, { from: "open", to: "closed" }]]);
      // `$SINCE` bounds the rows as it bounds the find, by the local date: a mark one local day later lists neither.
      expect(scanned(sh(scan, { ...keys, SINCE: dayAfter(local), TZ })), TZ).toEqual({ files: [], changes: [] });
    }

    // 6. The week check: one ISO week, one row; then a second week with no row is a MISMATCH. One python3 process, on PATH for this block alone.
    const py = findOnHostPath("python3");
    if (py === null) throw new Error("python3 is not on this host's PATH; cadence's week-check block needs it");
    const pyDir = join(install.tmp, "path-python3");
    mkdirSync(pyDir);
    symlinkSync(py, join(pyDir, "python3"));
    const withPy = { CO, PATH: `${skillEnv().PATH}${delimiter}${pyDir}` };
    writeFileSync(log, "# Activity Log\n\n## Active Hours per Week\n\n| Week of (Mon) | Days active | Avg active hours/day |\n|---------------|-------------|----------------------|\n| 2026-09-28    | 2           | 2.0                  |\n\n## Daily Log\n\n## 2026-09-28 (Mon) [9-10]\n\n## 2026-10-01 (Thu) [9-12]\n");
    const matched = sh(weeks, withPy);
    expect([matched.status, matched.stdout], matched.stderr).toEqual([0, "2 daily entries, 1 week rows, 1 distinct ISO weeks\n"]);
    writeFileSync(log, `${readFileSync(log, "utf-8")}\n## 2026-10-06 (Tue) [9-10]\n`);
    const mismatched = sh(weeks, withPy);
    expect([mismatched.status, mismatched.stdout], mismatched.stderr).toEqual([0, "3 daily entries, 1 week rows, 2 distinct ISO weeks\nMISMATCH: 2 distinct ISO weeks vs 1 week rows\n"]);

    // 9. The digest's directory, and the refusal that keeps an empty pair from naming `/`.
    const made = sh(digestDir, keys);
    expect([made.status, made.stdout, existsSync(join(p.wb, "shared", "memos"))], made.stderr).toEqual([0, "", true]);
    const refused = sh(digestDir, { ...keys, WORKBENCH: "" });
    expect([refused.status, refused.stderr]).toEqual([1, "fusion bug: WORKBENCH or OUT_MEMO empty — refusing to write the digest\n"]);
  }, 60_000);

  it("/fusion:check ## gitignore: appends the class L lines an untracked workbench lacks, the negation an excluded workbench.json needs, and nothing on a second run", () => {
    expect(install.failure).toBeNull();
    expect(install.status).toBe(0);
    const p = setUp("check-gitignore-project");
    const [loop, ...rest] = shippedBlocks("check", "## gitignore —");
    expect(rest).toEqual([]);
    const sh = () => run("bash", ["-c", loop], { cwd: p.root, env: skillEnv() });
    const appended = (...entries: string[]) => entries.map((e) => `gitignore: appended fusion-workbench/${e} to ${realpathSync(p.root)}/.gitignore\n`).join("");
    const lines = (...entries: string[]) => entries.map((e) => `fusion-workbench/${e}\n`).join("");

    // Not yet tracked: every class L entry no rule covers gets its line (decision 261214-2148, option 2); `.json-state/` carries the codec's own `*`.
    const first = sh();
    expect([first.status, first.stdout], first.stderr).toEqual([0, appended(".session-marker", ".checkout-id", ".cadence-anchors", ".check-stamps", "monitor", ".commit-lock/*", ".guard-state/*")]);
    const again = sh();
    expect([again.status, again.stdout], again.stderr).toEqual([0, ""]);

    // Tracked, with workbench.json excluded and only .checkout-id of class L ignored.
    writeFileSync(join(p.root, ".gitignore"), "fusion-workbench/workbench.json\nfusion-workbench/.checkout-id\n");
    committed(p.root, "workbench tracked");
    expect(git(p.root, "ls-files", "--error-unmatch", "fusion-workbench/workbench.json").status).not.toBe(0);
    // `.json-state/` is ignored by the `*` file the codec writes into it; without that file no rule covers it.
    rmSync(join(p.wb, ".json-state", ".gitignore"));
    const repaired = sh();
    expect([repaired.status, repaired.stdout], repaired.stderr).toEqual([
      0,
      `gitignore: workbench.json was excluded — negation appended to ${realpathSync(p.root)}/.gitignore\n${appended(".session-marker", ".cadence-anchors", ".check-stamps", "monitor", ".commit-lock/*", ".json-state/*", ".guard-state/*")}`,
    ]);
    const after = `fusion-workbench/workbench.json\nfusion-workbench/.checkout-id\n!fusion-workbench/workbench.json\n${lines(".session-marker", ".cadence-anchors", ".check-stamps", "monitor", ".commit-lock/*", ".json-state/*", ".guard-state/*")}`;
    expect(readFileSync(join(p.root, ".gitignore"), "utf-8")).toBe(after);
    expect(git(p.root, "check-ignore", "-q", "fusion-workbench/workbench.json").status).toBe(1);

    // The codec's ignore file back: a clean project, and no line is appended twice.
    writeFileSync(join(p.wb, ".json-state", ".gitignore"), "*\n");
    const clean = sh();
    expect([clean.status, clean.stdout], clean.stderr).toEqual([0, ""]);
    expect(readFileSync(join(p.root, ".gitignore"), "utf-8")).toBe(after);
  }, 60_000);

  it("/fusion:migrate ## Step 7's Node gate: NODE= on the host's node, the refusal for a node too old and for none on PATH", () => {
    expect(install.failure).toBeNull();
    expect(install.status).toBe(0);
    // Step 7 carries other blocks after the gate (the survey's status/ROUTE= block), so the gate is picked by what it prints, not by position.
    const gates = shippedBlocks("migrate", "## Step 7 —").filter((b) => b.includes('echo "NODE=') && b.includes('echo "REFUSED: the JSON migration needs Node'));
    expect(gates.length, "## Step 7 — carries exactly one Node gate block").toBe(1);
    const [gate] = gates;
    const want = (JSON.parse(readFileSync(join(install.home, "codec", "package.json"), "utf-8")) as { engines: { node: string } }).engines.node.replace(">=", "");
    const refusal = `REFUSED: the JSON migration needs Node ${want} or later, and node is missing or older. Install it and run /fusion:migrate again.\n`;
    const sh = (PATH: string) => run("bash", ["-c", gate], { cwd: install.tmp, env: { PATH, HOME: join(install.tmp, "home-dir"), FUSION_PLUGIN_ROOT: install.home } });

    const host = sh(install.path);
    expect([host.status, host.stdout], host.stderr).toEqual([0, `NODE=${process.version}\n`]);

    // A `node` first on PATH that reports an old version and fails the block's `-e` comparison.
    const oldNode = join(install.tmp, "path-old-node");
    mkdirSync(oldNode);
    stub(oldNode, "node", 'case "$1" in --version) echo v18.0.0 ;; -e) exit 1 ;; esac');
    const old = sh(`${oldNode}${delimiter}${install.path}`);
    expect([old.status, old.stdout], old.stderr).toEqual([0, refusal]);

    // No `node` at all: the install's PATH directory, every entry but node.
    const noNode = join(install.tmp, "path-gate-no-node");
    mkdirSync(noNode);
    for (const name of readdirSync(install.path)) if (name !== "node") symlinkSync(join(install.path, name), join(noNode, name));
    const none = sh(noNode);
    expect([none.status, none.stdout], none.stderr).toEqual([0, refusal]);
  });

  it("/fusion:help: the FUSION_SRC block prints the install home with FUSION_PLUGIN_ROOT set, and UNRESOLVED without it", () => {
    expect(install.failure).toBeNull();
    expect(install.status).toBe(0);
    const [resolveRoot, ...rest] = shippedBlocks("help", "# Fusion — self-explainer");
    expect(rest).toEqual([]);
    const p = setUp("help-project");
    const set = run("bash", ["-c", resolveRoot], { cwd: p.root, env: skillEnv() });
    expect([set.status, set.stdout], set.stderr).toEqual([0, `source root: ${install.home}\n`]);
    const { FUSION_PLUGIN_ROOT: _unset, ...without } = skillEnv();
    const unset = run("bash", ["-c", resolveRoot], { cwd: p.root, env: without });
    expect([unset.status, unset.stdout, unset.stderr]).toEqual([0, "source root: UNRESOLVED (FUSION_PLUGIN_ROOT is unset)\n", ""]);
  }, 60_000);
});
