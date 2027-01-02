#!/bin/sh
# screen2app editor for Linux. Runs straight away with glibc 2.43 or newer (Fedora 44+); on an older system it runs
# in a Fedora 44 container (podman or docker) and draws the editor in a window on your desktop.
set -eu
here="$(dirname "$(readlink -f "$0")")"
if [ "${1:-}" = "--install-shortcut" ]; then
  apps="${XDG_DATA_HOME:-$HOME/.local/share}/applications"; mkdir -p "$apps"
  printf '[Desktop Entry]\nType=Application\nName=screen2app editor\nComment=Design screens and export a One app\nExec="%s"\nIcon=%s\nTerminal=false\nCategories=Development;\n' \
    "$here/screen2app-editor" "$here/icon.png" > "$apps/screen2app-editor.desktop"
  echo "Added screen2app editor to your applications menu."; exit 0
fi
docs="${HOME}/Documents/screen2app"
mkdir -p "$docs"

have="$(getconf GNU_LIBC_VERSION 2>/dev/null | awk '{print $2}')"
# true when $1 is at least $2
atleast() { [ "$(printf '%s\n%s\n' "$2" "$1" | sort -V | head -n 1)" = "$2" ]; }
if [ -z "${SCREEN2APP_CONTAINER:-}" ] && [ -n "$have" ] && atleast "$have" 2.43; then
  exec "$here/app/run" "$@"
fi

engine="$(command -v podman || command -v docker || true)"
if [ -z "$engine" ]; then
  echo "This system has glibc ${have:-unknown}; the editor needs 2.43 or newer." >&2
  echo "Install podman (or docker) and run this again: it then runs in a Fedora 44 container." >&2
  exit 1
fi
if [ -z "${DISPLAY:-}" ]; then echo "No DISPLAY: run this from a desktop session." >&2; exit 1; fi

image="screen2app-editor-linux:1"
if ! "$engine" image inspect "$image" >/dev/null 2>&1; then
  echo "Building the Fedora 44 image once (a few minutes)..."
  "$engine" build -t "$image" -f "$here/Containerfile" "$here"
fi

# the editor window is 1600x960 plus its title and menu bar: give the container screen that much, but never more than fits on yours
size="${SCREEN2APP_SIZE:-}"
if [ -z "$size" ]; then
  dims="$(xdpyinfo 2>/dev/null | awk '/dimensions:/{print $2}')"
  sw="${dims%x*}"; sh="${dims#*x}"
  [ -n "$sw" ] || { sw=1920; sh=1080; }
  w=$((sw - 40)); h=$((sh - 60))
  [ "$w" -gt 1640 ] && w=1640; [ "$h" -gt 1020 ] && h=1020
  size="${w}x${h}"
  if [ "$w" -lt 1640 ] || [ "$h" -lt 1020 ]; then echo "Your screen is small: the editor window may be cut off. Try a larger screen or SCREEN2APP_SIZE=WxH." >&2; fi
fi
xauth="${XAUTHORITY:-$HOME/.Xauthority}"
extra=""
[ -e /dev/dri ] && extra="--device /dev/dri"
[ "$(basename "$engine")" = docker ] && extra="$extra --user $(id -u):$(id -g)"
# shellcheck disable=SC2086
exec "$engine" run --rm --network=host --ipc=host --security-opt label=disable $extra \
  -e DISPLAY="$DISPLAY" -e XAUTHORITY=/tmp/xauth -e LIBGL_ALWAYS_SOFTWARE=1 -e GSK_RENDERER=cairo \
  -e XDG_RUNTIME_DIR=/tmp/xdg -e HOME=/ehome \
  -v /tmp/.X11-unix:/tmp/.X11-unix -v "$xauth":/tmp/xauth:ro \
  -v "$here/app":/app:ro -v "$docs":/ehome/Documents/screen2app \
  "$image" sh -c "
    mkdir -p /tmp/xdg && chmod 700 /tmp/xdg
    weston --backend=x11 --shell=kiosk --width=${size%x*} --height=${size#*x} --socket=wl-s2a >/tmp/weston.log 2>&1 &
    sleep 5
    cd /app && WAYLAND_DISPLAY=wl-s2a GDK_BACKEND=wayland ./run"
