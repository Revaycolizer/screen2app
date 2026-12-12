#!/usr/bin/env bash
# One command from a fresh clone: pinned One, the pantry example, and a build of it.
# Usage: bun install && bun run quickstart   (Node: npm install && npm run quickstart)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
S="$(cd "$(dirname "$0")" && pwd)"
bash "$S/install-one.sh"
bash "$S/example.sh" pantry "$ROOT/out/pantry"
(cd "$ROOT/out/pantry" && bash "$S/one.sh" build)
echo
echo "built out/pantry. Next: cd out/pantry && bash ../../scripts/one.sh dev"
