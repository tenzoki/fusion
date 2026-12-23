---
description: Set fusion up in a project, once — create the workspace, write the marker, seed the voice profiles, refresh the monitor, and run the periodic checks that are due
allowed-tools: [Bash, Read, Write, Edit, AskUserQuestion]
disable-model-invocation: true
---

# Fusion setup

Run this once per project, and again after an update of fusion or when the workspace is damaged. A session does not need it to start working.

Step 0 creates the workspace and writes the marker; Step 0d puts the voice profiles in place.

The periodic checks are facts about the *installation*. They live in `/fusion:check`; Step 0 says which are due and Step 1 runs those.

## CRITICAL — Setup is the ONLY place a workbench is created

Setup is the single point where a fusion workbench is bootstrapped. The workbench lands at `./fusion-workbench/` relative to the directory `pwd` reports when this workflow runs. After setup completes, every subsequent fusion agent and hook locates the workbench by walking *upward* from its working directory until it finds the marker file `fusion-workbench/.fusion-setup` (written in Step 0 below). Without that marker, agents halt and hooks no-op — fusion does NOT bootstrap a workbench in any directory other than the one setup ran in.

This makes setup deliberately strict: run it once, at the project root you want fusion to govern. Run in a subfolder, it produces two independent fusion projects — one at the subfolder and one at the parent, if that had setup before. Walk up to the intended root first.

**Never** prepend `cd <something>` to the commands below. Run them as written, so the workbench lands at `./fusion-workbench/` relative to the directory the user invoked setup from.

## Step 0 — Confirm and create workspace

```bash
pwd
```

Note the path: the workbench is created here.

### Superseded-format check (CRITICAL — refuse, do not migrate)

**This runs before the `mkdir` below.** Setup does **not** migrate — `/fusion:migrate` does. Setup's job here is to notice.

**A `work-packages/` container holding work-package directories is the CURRENT layout and is never a finding.** That is what a workbench looks like now: one directory per work package, holding that package's own stores, beside the `shared/` stores for everything with no item to belong to (`rules/fusion-workbench-conventions.md` `## fusion-workbench Layout`). Setup creates `work-packages/` itself, below. A probe that refused a container would refuse the ordinary shape and route every user to a migration that must not run.

**A v11 store name is refused.** `circles/`, `shared/planning/` and `shared/consult/` were read beside their v12 names until the window closed at `13.0.0`, and nothing reads them since, so the probe prints one `LEGACY-STORES` line naming each one it finds and Setup stops: `/fusion:migrate` renames them, then Setup runs again.

Detection is by artefact presence, not by version. A pre-v4, v4-era or bracket-marked shape is `/fusion:migrate`'s to recognise, and it refuses with the `v11.11.1` route; setup probes for none of them. Read-only:

```bash
WB=./fusion-workbench; OLD=0; L=""; for s in circles shared/planning shared/consult; do [ -d "$WB/$s" ] && L="$L $s/"; done
[ -n "$L" ] && OLD=1 && echo "LEGACY-STORES:$L (v11 names; run /fusion:migrate, then Setup again)"; echo "OLD=$OLD"
```

- **`LEGACY-STORES`**, `OLD=1` — say the line to the user once, in the chat language, and **stop Setup here, creating nothing**.
- **`OLD=0`** — nothing out of format here. Continue with the `mkdir` below. Say nothing about it.

Only when `OLD=0`, create the workbench directory alone and let the codec decide what it is. This is the only `initialize` sent anywhere, and it comes before any other write:

```bash
mkdir -p ./fusion-workbench && "$FUSION_PLUGIN_ROOT/bin/fusion-write" initialize --workbench ./fusion-workbench; echo "exit=$?"
```

- **`result=initialized` or `result=reused`, `exit=0`**: the workbench is JSON-controlled (a new one, or one whose earlier run stopped before the marker). Continue.
- **`result=legacy`, `exit=0`**: a workbench set up before the JSON cutover, marked by its `.fusion-setup` or holding a fusion store (`work-packages`, `circles`, `shared`) whose marker was lost; the marker block below writes it again. `/fusion:migrate` converts its Markdown control data. Continue exactly as before, and say nothing about it.
- **Any other exit: stop Setup here and create nothing more.** Say the `fusion-write:` line to the user. On `exit=6` the line names a reason. With `target-not-empty`, name every entry the codec named: `.DS_Store` and `.gitkeep` count like any file. The directory holds no fusion store, so it is no workbench: the user moves those entries away, or runs Setup where the workbench should be. With `manifest-present`, say the directory already holds a JSON-controlled workbench, which the codec never replaces; Setup run again reuses it. On `exit=7` the outcome is unknown: run Setup again, and it finishes the intent `inspect` names. Never resend or retry by hand.

Then the stores, in this order before the marker:

```bash
mkdir -p ./fusion-workbench/work-packages ./fusion-workbench/shared/plans ./fusion-workbench/shared/issues ./fusion-workbench/shared/decisions ./fusion-workbench/shared/analyses ./fusion-workbench/shared/reviews ./fusion-workbench/shared/investigations ./fusion-workbench/shared/consultations ./fusion-workbench/shared/history ./fusion-workbench/shared/memos ./fusion-workbench/archive ./fusion-workbench/.guard-state
```

This is the layout defined in `rules/fusion-workbench-conventions.md` `## fusion-workbench Layout`, which enumerates every store and every root-anchored surface. Two facts about it are Setup's own:

- **`work-packages/` is created empty, and Setup creates nothing inside it.** A work package's container and its own stores come into existence when the package is filed and when its first artefact is written; Setup has no item to create one for.
- **Of the root-anchored surfaces, only `.guard-state/` is pre-created above.** The rest appear when their consumer first writes them, at the fixed root-relative paths the layout names; never create one anywhere else, because no consumer has a fallback path.

Write the setup marker — the file every agent and hook looks for to confirm fusion is set up here — and read which periodic checks are due. The marker is rewritten only when its content would change; `rules/workbench-tracking.md` `## The setup marker is written on change, not on every run` says why that matters.

```bash
M=./fusion-workbench/.fusion-setup
V="$(grep '"version"' "$FUSION_PLUGIN_ROOT/.claude-plugin/plugin.json" | head -1 | sed -E 's/.*"version": *"([^"]+)".*/\1/')"
[ -n "$V" ] || { echo "marker-version-unresolved"; exit 0; }
if command -v node >/dev/null 2>&1; then node -e '
const fs = require("fs"); const [m, v] = process.argv.slice(1);
let o = null; try { o = JSON.parse(fs.readFileSync(m, "utf8")); } catch {}
if (typeof o !== "object" || o === null) o = {};
const before = JSON.stringify(o);
if (typeof o.setup_at !== "string") o.setup_at = new Date().toISOString().slice(0, 19);
o.plugin_version = v;
delete o.checks;
const after = JSON.stringify(o);
if (after !== before) fs.writeFileSync(m, after + "\n");
console.log("marker=" + (after !== before ? "written" : "unchanged"));
' "$M" "$V"; elif [ ! -f "$M" ]; then printf '{"setup_at":"%s","plugin_version":"%s"}\n' "$(date -u +%Y-%m-%dT%H:%M:%S)" "$V" > "$M"; elif ! grep -qF "\"plugin_version\":\"$V\"" "$M"; then if grep -q '"plugin_version"' "$M"; then S="s/(\"plugin_version\" *: *\")[^\"]*\"/\1$V\"/"; else S="1s/^\{/{\"plugin_version\":\"$V\",/;1s/,\}/}/"; fi; sed -E "$S" "$M" > "$M.tmp" && mv "$M.tmp" "$M"; fi
"$FUSION_PLUGIN_ROOT/bin/fusion-checks-due"
```

`marker=unchanged` means nothing was written and the file's modification time did not move, which is the property the tracking rule asks for. `marker=written` means the marker was missing, carried another version, or still carried the `checks` object it drops. `checks_due=` comes from `bin/fusion-checks-due`, which the session-start hook shares; it reads `.check-stamps`, which never travels.

**`marker-version-unresolved` says the version could not be read, which is not the same as the version matching.** The version decides both halves, so an unreadable one leaves no comparison to make and no due list to compute: the block writes nothing and prints that token. Setup is not blocked. A marker is never written with an empty version, because the next run cannot tell an empty one apart from a real one. Report the token together with whichever outcome followed: an existing marker was left exactly as it stands, or the workbench has no marker at all and is therefore not set up here until the session is restarted and Setup run again.

**`checks_due=unread` says no due list was computed, and its parenthesis says why.** On `(no node on PATH)` the shell fallback writes a missing marker, or sets `plugin_version` in place and keeps every other key, so the workbench is set up; and every fusion hook is a node program, so none of them is running either. Report both facts and continue. On any other reason node ran and wrote the marker: report the reason alone and continue.

## Step 0t — The intermediate-file directory

Create it, grant it, link `tmp` to it; `fusion-tmp=absent` blocks nothing:

```bash
T="$FUSION_PLUGIN_ROOT/bin/fusion-tmp"; [ -x "$T" ] && for c in path grant link; do "$T" $c || echo "fusion-tmp $c: exit $?"; done || echo "fusion-tmp=absent"
```

## Step 0d — Ensure stylometric profiles are present locally

Two profile families seed the project's user-facing voice, both at `./fusion-workbench/stilwerk/` so each project can edit them without affecting other projects or the module:

- `default-voice-{en,de}.yaml` — the long-form **writing** profile (cadence, vocabulary, structural patterns for narrative outputs: session summaries, consultant reports, analysis reports, spec/plan prose).
- `chat-voice-{en,de}.yaml` — the short-form **chat** profile (anti-pattern blacklist plus a minimal terse-and-direct whitelist for approval prompts, AskUserQuestion text, status reports, chat replies).

```bash
mkdir -p ./fusion-workbench/stilwerk
PROV=./fusion-workbench/.asset-provenance; [ -f "$PROV" ] || : > "$PROV"
for rel in stilwerk/default-voice-en.yaml stilwerk/default-voice-de.yaml stilwerk/chat-voice-en.yaml stilwerk/chat-voice-de.yaml; do
  [ -f "./fusion-workbench/$rel" ] && continue
  cp "$FUSION_PLUGIN_ROOT/$rel" "./fusion-workbench/$rel" || continue
  echo "${rel#stilwerk/} copied"
  h="$(shasum -a 256 "./fusion-workbench/$rel" | cut -c1-64)"
  grep -v "  $rel$" "$PROV" > "$PROV.t"; printf '%s  %s\n' "$h" "$rel" >> "$PROV.t"; mv -f "$PROV.t" "$PROV"
done
```

The copy is idempotent — an existing file is left untouched, so any project-local edits to the profiles survive subsequent setups.

**What the loop adds to the copy is the stamp**, the third input the `assets` selector of `/fusion:check` needs (`rules/fusion-workbench-conventions.md` `## fusion-workbench Layout`). `./fusion-workbench/.asset-provenance` holds one line per asset in the shape `shasum -a 256` prints: the checksum, two spaces, the asset's path relative to the workbench. Only a file this run actually copied is stamped here; a file that was already present is deliberately left unstamped.

If `$FUSION_PLUGIN_ROOT` is not set or the copy fails, report it and do not block Setup.

## Step 1 — Run the periodic checks that are due

Step 0 printed `checks_due=`. On `none`, say nothing at all and go to Step 2 — the ordinary case in an unchanged installation. On `unread`, say that no due list was computed and that `/fusion:check` runs the whole set by hand.

**One or more selectors: perform them here.** A skill body cannot invoke a slash command, so read `$FUSION_SRC/skills/check/SKILL.md` and execute the section of each named selector inline, then its stamp block over exactly the selectors you ran. That body owns the procedures and their reporting; restate none of it here, and do not tell the user to type the command instead.

Resolve the root once, first — nothing the module ships exists at a consuming project's root:

```bash
if [ -x "${FUSION_PLUGIN_ROOT:-}/bin/fusion-source-root" ]; then FUSION_SRC="$("$FUSION_PLUGIN_ROOT/bin/fusion-source-root")"
elif [ -n "${FUSION_PLUGIN_ROOT:-}" ]; then FUSION_SRC="$FUSION_PLUGIN_ROOT"; else FUSION_SRC=""; fi
echo "source root: ${FUSION_SRC:-UNRESOLVED (FUSION_PLUGIN_ROOT is unset)}"
```

**`UNRESOLVED` is not a path and nothing here reads through it** (`bin/fusion-source-root`'s header carries the branch). Say so, say the due checks were not run and stay due, and tell the user to restart the session so the SessionStart hook exports the variable. **A due selector is not a blocking check either way:** nothing here blocks the session, and a check not run stays due.

## Step 2 — Refresh the monitor

The dashboard program in the workbench is a copy, so it goes stale with an update. Replacing it by `mv` is safe while one is running:

```bash
[ -f "${FUSION_PLUGIN_ROOT:-}/bin/monitor" ] && { cp "$FUSION_PLUGIN_ROOT/bin/monitor" ./fusion-workbench/monitor.new && chmod +x ./fusion-workbench/monitor.new && mv -f ./fusion-workbench/monitor.new ./fusion-workbench/monitor; } || echo "monitor=not refreshed"
```

## Step 3 — The event log

`./fusion-workbench/orchestrator-events.jsonl` is append-only across every session and checkout. Create it when missing, with a touch-or-append pattern and never a truncating `>` redirect:

```bash
[ -f ./fusion-workbench/orchestrator-events.jsonl ] || touch ./fusion-workbench/orchestrator-events.jsonl
```

Write no row here: the hooks write the log, and the monitor reads it.

## Done

Report Setup complete with: the workspace path, what Step 0's marker block reported (`marker=`, `checks_due=`, or `marker-version-unresolved`), every Step 0t line and warning, `monitor=not refreshed` if Step 2 printed it, and which checks Step 1 ran and what each said. End with the two usual next moves: name a task, or claim a work package. Last, run `"$FUSION_PLUGIN_ROOT/bin/fusion-session-context"` and work with the lines it prints from now on: what the session start printed is older than this setup.
