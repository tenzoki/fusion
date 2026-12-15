The record-path resolver decides "inside the workbench" lexically, so a symlinked absolute path is refused and a relative `..` path is passed to the codec
---
`controlPathOf` in `hooks/lib/record-path.ts` tests containment with `path.relative(workbench, abs)` on the spellings as given, with no `realpath` on either side. Two results follow, and they point in opposite directions:

1. **An absolute path through an alias is refused.** `bin/fusion-workbench-root` prints `pwd -P`, the physical path, so `FUSION_WORKBENCH` (and `fusion-write`'s `$root/fusion-workbench`) is physical. An absolute argument spelled through a symlink is "outside". Measured on this machine, where `/projects` is a symlink to `System/Volumes/Data/Projects`:
   `./bin/fusion-record show /projects/productive/F04-FUSION/fusion/fusion-workbench/work-packages/261214-2140-pilot-defects-codec-interface-first/plans/261214-2148-plan-pilot-defects-codec-interface-first.md`
   gives exit 2, `… lies outside the workbench /System/Volumes/Data/Projects/productive/F04-FUSION/fusion/fusion-workbench`. The same file by its physical path resolves. `bin/fusion-rules` itself prints `/projects/...` paths here, so an agent composing absolute paths from what the plugin hands it can hit this. macOS's `/tmp` → `/private/tmp` and `/var` → `/private/var` are the same shape. The same refusal reaches `fusion-write --record|--plan|--evidence|--on` through `resolved` in `hooks/lib/record-write.ts`.
2. **A relative path with `..` is not refused by the resolver.** In the `arg.includes("/")` branch, `rel` falls back to `arg` as given when neither probe lands, and a control-shaped `rel` is returned `ok`. `./bin/fusion-record show ../../etc/package.json` exits 0 with the codec's multi-kilobyte `schema-invalid` answer (the `workbench_path` pattern in `codec/schemas/common.schema.json` refuses `..`). Nothing escapes, because the codec holds, but the resolver's header promises exit 2 for a path it cannot resolve, and the absolute branch refuses the same target.

Scope: `bin/fusion-record show`, and every path flag of `bin/fusion-write`.
---
**Filed by:** reviewer, Kai Stalmann <ks@qantr.com>
**Cross-references:** `261214-2148-plan-pilot-defects-codec-interface-first.md` step 1; `hooks/lib/record-path.ts` `controlPathOf`, `inside`; `bin/fusion-workbench-root`

**Fix direction:** decide containment on resolved paths. `realpath` the workbench once, and `realpath` the argument (or its deepest existing ancestor, for a control path not yet written) before `relative`. Then refuse every result that lands outside, whichever branch produced it, so both cases above end in the resolver's own exit 2.

**Acceptance:** in `hooks/lib/__tests__/` or `codec/src/__tests__/round-trip-cli.test.ts`, with a fixture workbench reached through a symlinked parent: (a) `show <absolute narrative path through the symlink>` answers `ok:true` at the control path; (b) `show ../outside/package.json` and `show sub/../../outside/x.record.json` exit 2 from the resolver with nothing on stdout. Both fail at `bf5bf302`.

**Resolved:** fixed in `2aeb3089` (code-implementer, verified by the orchestrator: catalog, codec and hooks suites exit 0).
