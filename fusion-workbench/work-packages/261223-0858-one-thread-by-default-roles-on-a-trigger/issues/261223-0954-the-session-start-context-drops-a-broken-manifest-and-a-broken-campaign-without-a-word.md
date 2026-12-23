The session start context drops a broken manifest and a broken campaign without a word
---
Medium. `bin/fusion-session-context` discards the error of two of its three parts. The session then works without the project's rules, or without its package and campaign, and nothing says so.
---
**Filed by:** reviewer, Kai Stalmann <ks@qantr.com>

Both run in scratch, exit 0 each time:

1. **Manifest.** `rules/context-manifest.yaml` with one unit lacking `topics:`. `fusion-rules orchestrator` exits 3 and names the fault. The context prints no `rule=` line and no reason, because the call ends in `2>/dev/null | sed`. Every manifest rule for the orchestrator is missing. Before 14.0.0 Setup ran the helper itself and `rules/agent-setup.md` told it to stop on that exit.
2. **Campaign.** `campaigns/c/campaign.json` that does not parse, for example after a conflict, with a package claimed. `session-scope.js context` throws before it writes, so `package=` and `campaign=` are both missing although the paths resolved to the package. A lane checkout then neither syncs nor files its questions, and `mode=autonomous` is lost.

The core interprets `paths=unresolved:` and an empty output, not these partial ones.

Direction: a `rule=unresolved: <reason>` line; print `package=` before campaigns are read, and `campaign=unresolved: <reason>` on failure; one clause in the core for both.

**Shown fixed by:** both cases above print a line with the reason, and the second still prints `package=`.

---
Resolved: bin/fusion-session-context reads each part on its own and prints one line per failure with its reason
