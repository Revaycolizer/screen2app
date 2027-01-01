#!/usr/bin/env bash
# Fails when any text file we own is over 100 lines.
# Pruned by path: node_modules, .git, dist (at any depth), .next, .one, out, scratch and .cache at the root.
# Skipped by name: package-lock.json, bun.lock, routes.d.ts, images, logs. Binary files are skipped.
set -euo pipefail
ROOT="${1:-$(cd "$(dirname "$0")" && pwd)}"
LIMIT="${LOC_LIMIT:-100}"
cd "$ROOT"
mapfile -t files < <(find . \
  \( -path ./node_modules -o -path ./.git -o -name dist -o -path ./.cache -o -path ./out \
     -o -path ./scratch -o -name node_modules -o -name .next -o -name .one \) -prune -o \
  -type f ! -name package-lock.json ! -name bun.lock ! -name 'routes.d.ts' ! -name '*.png' ! -name '*.jpg' \
  ! -name '*.gif' ! -name '*.webp' ! -name '*.log' -print | sort)
over=0
total=0
for f in "${files[@]}"; do
  grep -Iq . "$f" 2>/dev/null || [ ! -s "$f" ] || continue   # skip binary files
  n=$(awk 'END { print NR }' "$f")   # counts a last line with no final newline
  total=$((total + 1))
  if [ "$n" -gt "$LIMIT" ]; then
    echo "OVER $n $f"
    over=$((over + 1))
  fi
done
echo "check-loc: $total files checked, $over over $LIMIT lines"
echo "$over over $LIMIT"
[ "$over" -eq 0 ]
