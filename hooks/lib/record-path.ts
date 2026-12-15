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
 *   absolute               made workbench-relative
 *   contains a `/`         workbench-relative when it exists there, else relative
 *                          to `cwd` when that exists inside the workbench, else
 *                          workbench-relative as given
 *   no `/`                 a basename (`_*_` a glob): one workbench-wide lookup,
 *                          a migration's kept originals skipped
 *                          (`rules/fusion-workbench-conventions.md` `## Filename Patterns`)
 *
 * Containment is decided on physical paths, never on spellings: the workbench
 * and the argument (or, for a file not yet written, its deepest existing
 * ancestor) are each resolved through their symlinks first, because
 * `bin/fusion-workbench-root` prints `pwd -P` while a caller may hold an alias
 * of the same directory. A result outside the workbench is refused, whichever
 * branch produced it.
 *
 * The control-file grammar is `./stores.ts`'s, not a copy: the path that
 * results is returned as given when `isControlFile` admits its name or it is a
 * campaign record (the codec answers for it, existing or not); a narrative is
 * mapped to the one control file beside it that `narrativeOf` pairs with it
 * (its record, its container's package file, or the evidence record of the
 * report it is), several such files are refused naming each, and anything else
 * is refused.
 */

import { existsSync, readdirSync, realpathSync } from "node:fs";
import { basename, dirname, isAbsolute, join, posix, relative, resolve, sep } from "node:path";
import { isMigrationOriginal } from "./citation-corpus.js";
import { CAMPAIGN_RECORD, isControlFile, narrativeOf } from "./stores.js";

export type ControlPath = { ok: string } | { error: string };

/** `p` with its deepest existing ancestor resolved through symlinks and the missing rest appended. */
function physical(p: string): string {
  const missing: string[] = [];
  for (let at = resolve(p); ; at = dirname(at)) {
    try {
      return join(realpathSync(at), ...missing);
    } catch {
      if (dirname(at) === at) return resolve(p);
      missing.unshift(basename(at));
    }
  }
}

/** The workbench-relative form of the physical `abs`, or null when it lies outside the physical `workbench`. */
function inside(workbench: string, abs: string): string | null {
  const rel = relative(workbench, abs);
  return rel === "" || rel === ".." || rel.startsWith(`..${sep}`) || isAbsolute(rel) ? null : rel.split(sep).join("/");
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

/** The control files beside the narrative `rel` that `narrativeOf` pairs with it. */
function partners(workbench: string, rel: string): string[] {
  const dir = posix.dirname(rel);
  const abs = join(workbench, dir);
  if (!existsSync(abs)) return [];
  return readdirSync(abs, { withFileTypes: true })
    .filter((e) => e.isFile() && isControlFile(e.name) && narrativeOf(posix.join(dir, e.name)) === rel)
    .map((e) => posix.join(dir, e.name))
    .sort();
}

export function controlPathOf(workbench: string, arg: string, cwd: string = process.cwd()): ControlPath {
  const wb = physical(workbench);
  let rel: string | null;
  if (isAbsolute(arg)) {
    rel = inside(wb, physical(arg));
  } else if (arg.includes("/")) {
    const fromWorkbench = inside(wb, physical(join(wb, arg)));
    const fromCwd = inside(wb, physical(resolve(cwd, arg)));
    const exists = (r: string | null): r is string => r !== null && existsSync(join(wb, r));
    rel = exists(fromWorkbench) ? fromWorkbench : exists(fromCwd) ? fromCwd : fromWorkbench;
  } else {
    const found = lookup(wb, arg);
    if (found.length !== 1) return { error: found.length === 0 ? `no file named ${arg} in the workbench` : `${arg} names ${found.length} files, so none is chosen: ${found.join(", ")}` };
    rel = found[0];
  }
  if (rel === null) return { error: `${arg} lies outside the workbench ${wb}` };
  const name = posix.basename(rel);
  if (isControlFile(name) || name === CAMPAIGN_RECORD) return { ok: rel };
  if (!rel.endsWith(".md")) return { error: `${rel} is neither a control file nor a narrative (.md)` };
  const found = partners(wb, rel);
  if (found.length === 1) return { ok: found[0] };
  return {
    error: found.length === 0
      ? `${rel} has no control file beside it (its record, its container's package file, or the evidence record of the report it is)`
      : `${rel} pairs with ${found.length} control files, so none is chosen: ${found.join(", ")}`,
  };
}
