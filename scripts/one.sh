#!/usr/bin/env bash
# Runs the pinned One binary from .cache/one with telemetry off: bash scripts/one.sh <args>
set -euo pipefail
ROOT="${ONE_ROOT:-$(cd "$(dirname "$0")/.." && pwd)}"
if [ ! -x "$ROOT/.cache/one/bin/one" ]; then
  echo "run: bun run install:one (or: npm run install:one)" >&2
  exit 1
fi
export DO_NOT_TRACK=1 NEXT_TELEMETRY_DISABLED=1 ONE_TELEMETRY_DISABLED=1
export ONE_HOME_DIR="$ROOT/.cache/one-home"
exec "$ROOT/.cache/one/bin/one" "$@"
