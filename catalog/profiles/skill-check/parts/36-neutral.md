  fi
  for p in .session-marker .cadence-anchors .check-stamps .commit-lock monitor .guard-state .json-state; do
    git ls-files --error-unmatch "fusion-workbench/$p" >/dev/null 2>&1 && echo "gitignore: class L entry $p is tracked — not repaired, report it"
  done
fi
if [ "$(git rev-parse --is-inside-work-tree 2>/dev/null)" = "true" ]; then
  for p in .session-marker .checkout-id .cadence-anchors .check-stamps monitor .commit-lock/ .json-state/ .guard-state/; do
    l="fusion-workbench/$p"; q="$l"; case "$p" in */) l="$l*"; q="${q}x" ;; esac
    git check-ignore -q --no-index "$q" && continue
    grep -qxF "$l" ./.gitignore 2>/dev/null || { [ -s ./.gitignore ] && [ -n "$(tail -c1 ./.gitignore)" ] && echo >> ./.gitignore; echo "$l" >> ./.gitignore; }
    git check-ignore -q --no-index "$q" && echo "gitignore: appended $l to $(pwd)/.gitignore" || echo "gitignore: $l still not ignored, a nested ignore file overrules it"
  done
fi
```

Every line printed goes into the Done report verbatim; nothing printed means nothing to report. The tracking rule names `workbench.json` (R3) and `.json-state/` (class L) with the rest.

## upstream — whether this checkout is behind its upstream (advisory)

