#!/usr/bin/env bash
# Builds the editor as an app and leaves the download in dist/:  bash scripts/build-editor-app.sh android|linux
#   android -> dist/screen2app-editor-android-arm64.apk
#   linux   -> dist/screen2app-editor-linux-x86_64.tar.gz (the app, a launcher and a Containerfile)
# Needs the pinned One (bash scripts/install-one.sh) and Bun. Android also needs the Android SDK (ANDROID_HOME).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
T="${1:?usage: build-editor-app.sh android|linux}"
OUT="$ROOT/dist"; mkdir -p "$OUT"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Android}"; export ANDROID_SDK_ROOT="${ANDROID_SDK_ROOT:-$ANDROID_HOME}"

bun "$ROOT/packages/editor/bin/prepare.ts"
cd "$ROOT/packages/editor/one"
bash "$ROOT/scripts/one.sh" build --target "$T"

case "$T" in
  android)
    cp .one/native/android/app.apk "$OUT/screen2app-editor-android-arm64.apk"
    ;;
  linux)
    pkg="$OUT/screen2app-editor-linux"
    rm -rf "$pkg"; mkdir -p "$pkg"
    cp -a .one/native/linux "$pkg/app"
    cp "$ROOT/scripts/linux-launch.sh" "$pkg/screen2app-editor"
    cp "$ROOT/packages/editor/one/public/app-icon.png" "$pkg/icon.png"
    cp "$ROOT/scripts/linux-container.Containerfile" "$pkg/Containerfile"
    chmod +x "$pkg/screen2app-editor"
    printf '%s\n' \
      "screen2app editor for Linux (x86_64)." \
      "Run ./screen2app-editor. Designs are saved in ~/Documents/screen2app." \
      "Run ./screen2app-editor --install-shortcut to add it, with its icon, to your applications menu." \
      "" \
      "With glibc 2.43 or newer (Fedora 44 or newer) it opens straight away." \
      "On an older system (Ubuntu 24.04, Debian 12, ...) it builds a Fedora 44 container once" \
      "(podman or docker, a few minutes and about 1 GB) and draws the editor in a window on your desktop." \
      "Set SCREEN2APP_CONTAINER=1 to use the container even when glibc is new enough." \
      "Set SCREEN2APP_SIZE=1400x850 to change the window size in the container." > "$pkg/README.txt"
    tar -C "$OUT" -czf "$OUT/screen2app-editor-linux-x86_64.tar.gz" screen2app-editor-linux
    ;;
  *) echo "unknown target: $T" >&2; exit 2 ;;
esac
ls -l "$OUT"
