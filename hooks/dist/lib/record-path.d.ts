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
export type ControlPath = {
    ok: string;
} | {
    error: string;
};
export declare function controlPathOf(workbench: string, arg: string, cwd?: string): ControlPath;
