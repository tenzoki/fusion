## When to read more

Read the file only when its row applies, then follow it, leaving out its commit, push, monitor and event-row steps, which do not exist on this host. Paths are relative to `$FUSION_PLUGIN_ROOT`.

| Trigger | File |
|---|---|
| The user names another role, or asks for its work such as an analysis or a customer document | `rules/orchestrator-roles.md` |
| Work that needs several packages or checkouts, so a written plan | `rules/orchestrator-roles.md` |
| A review: before a release, when the user asks, or when the change touches authentication or secrets, deletion or migration of stored data, locking or concurrency, or an interface or file format others depend on. The run's files are uncommitted: name them in the dispatch, with the base revision | `rules/orchestrator-roles.md` |
| The user asks for a reconciliation of the records | `rules/orchestrator-roles.md` |
| An operation on a work package, or the claimed one is complete | `rules/orchestrator-packages.md` |

These files use `$OUT_ISSUE`, `$OUT_DECISION`, `$OUT_PACKAGES`, `$SCAN_PLANS`, `$SCAN_ISSUES`, `$SCAN_DECISIONS` and `$SCAN_PACKAGES`. After claiming or releasing a package, run `fusion-paths` again, because the values change.
