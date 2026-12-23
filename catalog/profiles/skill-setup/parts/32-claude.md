
## Step 2 — Refresh the monitor

The dashboard program in the workbench is a copy, so it goes stale with an update. Replacing it by `mv` is safe while one is running:

```bash
[ -f "${FUSION_PLUGIN_ROOT:-}/bin/monitor" ] && { cp "$FUSION_PLUGIN_ROOT/bin/monitor" ./fusion-workbench/monitor.new && chmod +x ./fusion-workbench/monitor.new && mv -f ./fusion-workbench/monitor.new ./fusion-workbench/monitor; } || echo "monitor=not refreshed"
```
