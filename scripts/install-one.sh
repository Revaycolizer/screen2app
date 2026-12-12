#!/usr/bin/env bash
# Installs the One binary pinned in .one-version into .cache/one (never edits shell profiles or user-level bin dirs).
# The installer script is checked against the sha256 in .one-installer.sha256 before it runs.
# Re-pin after a deliberate change:  curl -fsSL https://onestack.dev/install.sh | sha256sum | sed 's/-$/one-install.sh/' > .one-installer.sha256
set -euo pipefail
ROOT="${ONE_ROOT:-$(cd "$(dirname "$0")/.." && pwd)}"
VER="$(tr -d '[:space:]' < "$ROOT/.one-version")"
PREFIX="$ROOT/.cache/one"
if [ "$("$PREFIX/bin/one" --version 2>/dev/null || true)" = "one v$VER" ]; then
  echo "one v$VER already installed in .cache/one"
  exit 0
fi
mkdir -p "$ROOT/.cache"
part="$ROOT/.cache/one-install.sh.part"
trap 'rm -f "$part"' EXIT
if ! curl -fsSL --proto '=https' --tlsv1.2 --connect-timeout 15 --max-time 300 --retry 5 --retry-all-errors https://onestack.dev/install.sh -o "$part"; then
  echo "download of the One installer failed" >&2
  exit 1
fi
want="$(awk 'NR==1{print $1}' "$ROOT/.one-installer.sha256")"
got="$(sha256sum "$part" | awk '{print $1}')"
if [ -z "$want" ] || [ "$got" != "$want" ]; then
  echo "refusing to run the One installer: sha256 mismatch" >&2
  echo "  expected: ${want:-<missing .one-installer.sha256>}" >&2
  echo "  got:      $got" >&2
  echo "If the change is expected, review the script, then re-pin:" >&2
  echo "  echo \"$got  one-install.sh\" > .one-installer.sha256" >&2
  exit 1
fi
mv "$part" "$ROOT/.cache/one-install.sh"
ONE_VERSION="$VER" ONE_NO_MODIFY_PATH=1 ONE_CLI_PREFIX="$PREFIX" sh "$ROOT/.cache/one-install.sh"
echo "installed: $("$PREFIX/bin/one" --version)"
