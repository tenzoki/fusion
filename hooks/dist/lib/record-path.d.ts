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
export type ControlPath = {
    ok: string;
} | {
    error: string;
};
export declare function controlPathOf(workbench: string, arg: string, cwd?: string): ControlPath;
