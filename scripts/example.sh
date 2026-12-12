#!/usr/bin/env bash
# Usage: bash scripts/example.sh <name> [outdir]   (default outdir: out/<name>)
# Generates examples/<name>/design.json into a One web app with the CLI.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
name="${1:-}"
if [ ! -f "$ROOT/examples/$name/design.json" ]; then
  echo "unknown example '$name'; available:" >&2
  ls "$ROOT/examples" >&2
  exit 2
fi
out="${2:-$ROOT/out/$name}"
force=()
# only the default folder may be replaced unasked; a custom folder must carry the marker
[ "$out" = "$ROOT/out/$name" ] && force=(--force)
ICON_CSS='https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@24,400..700,0..1,0&display=block'
FONT_CSS='https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;600;700&family=Roboto+Serif:wght@400;500;600;700&display=swap'
# CLI runtime: S2A_RUNTIME=node|bun, else bun when launched by `bun run`, else node.
rt="${S2A_RUNTIME:-}"
if [ -z "$rt" ]; then
  case "${npm_config_user_agent:-}" in bun/*) rt=bun ;; *) rt=node ;; esac
fi
case "$rt" in node | bun) ;; *) echo "S2A_RUNTIME must be node or bun (got '$rt')" >&2; exit 2 ;; esac
exec "$rt" "$ROOT/packages/screen2app/bin/screen2app.ts" "$ROOT/examples/$name/design.json" \
  --out "$out" --target one --page-size 2 ${force[@]+"${force[@]}"} \
  --icon-font-css "$ICON_CSS" --icon-font-family 'Material Symbols Rounded' --font-css "$FONT_CSS"
