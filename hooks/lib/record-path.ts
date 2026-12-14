/**
 * Which control file a path argument names: the one resolver behind
 * `fusion-record show <path>` (`hooks/record-args.ts`) and the path flags of
 * `fusion-write` (`--record`, `--plan`, `--evidence`, the path half of
 * `--on`; `lib/record-write.ts`).
 *
 * The codec's `show` takes a control path and nothing else
 * (`codec/schemas/protocol.schema.json` `$defs/record_selector`), while a
 * caller holds whatever it was given: the narrative it just wrote, a path
 * relative to the project root, an absolute one, or a citation's storeless
 * basename. This turns each into the control path, decided on disk, and
 * otherwise refuses naming what it found; it never picks among candidates.
 *
 *   absolute               made workbench-relative; outside the workbench refused
 *   contains a `/`         workbench-relative when it exists there, else relative
 *                          to `cwd` when that lands inside the workbench, else as given
 *   no `/`                 a basename (`_*_` a glob): one workbench-wide lookup,
 *                          a migration's kept originals skipped
 *                          (`rules/fusion-workbench-conventions.md` `## Filename Patterns`)
 *
 * The path that results is then returned as given when it has a control
 * file's shape (the codec answers for it, existing or not), mapped to its
 * pair partner when it is a narrative `<stem>.md` (`<stem>.record.json`
 * beside it, or `package.json` when it is its container's narrative), and
 * refused otherwise.
 */

import { existsSync, readdirSync } from "node:fs";
import { basename, dirname, isAbsolute, join, posix, relative, resolve, sep } from "node:path";
import { isMigrationOriginal } from "./citation-corpus.js";

/** `$defs/record_selector`'s pattern, the control file of a pair. */
const CONTROL = /(^|\/)(package|campaign|[^/]+\.record|[^/]+\.evidence)\.json$/;

export type ControlPath = { ok: string } | { error: string };

/** The workbench-relative form of `abs`, or null when it lies outside the workbench. */
function inside(workbench: string, abs: string): string | null {
  const rel = relative(workbench, abs);
  return rel === "" || rel.startsWith("..") || isAbsolute(rel) ? null : rel.split(sep).join("/");
}

/** Every workbench-relative file whose name matches `name`, `*` a glob, a migration's originals skipped. */
function lookup(workbench: string, name: string): string[] {
  const glob = new RegExp(`^${name.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`);
  return readdirSync(workbench, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && glob.test(e.name))
    .map((e) => inside(workbench, join(e.parentPath, e.name)))
    .filter((rel): rel is string => rel !== null && !isMigrationOriginal(rel))
    .sort();
}

export function controlPathOf(workbench: string, arg: string, cwd: string = process.cwd()): ControlPath {
  let rel: string;
  if (isAbsolute(arg)) {
    const r = inside(workbench, arg);
    if (r === null) return { error: `${arg} lies outside the workbench ${workbench}` };
    rel = r;
  } else if (arg.includes("/")) {
    const fromCwd = inside(workbench, resolve(cwd, arg));
    rel = !existsSync(join(workbench, arg)) && fromCwd !== null && existsSync(join(workbench, fromCwd)) ? fromCwd : arg;
  } else {
    const found = lookup(workbench, arg);
    if (found.length !== 1) return { error: found.length === 0 ? `no file named ${arg} in the workbench` : `${arg} names ${found.length} files, so none is chosen: ${found.join(", ")}` };
    rel = found[0];
  }
  if (CONTROL.test(rel)) return { ok: rel };
  if (!rel.endsWith(".md")) return { error: `${rel} is neither a control file nor a narrative (.md)` };
  const dir = dirname(rel);
  const stem = basename(rel, ".md");
  const record = posix.join(dir, `${stem}.record.json`);
  if (existsSync(join(workbench, record))) return { ok: record };
  if (basename(dir) === stem && existsSync(join(workbench, dir, "package.json"))) return { ok: posix.join(dir, "package.json") };
  return { error: `${rel} has no control file beside it (${stem}.record.json, or package.json for its container's narrative)` };
}
