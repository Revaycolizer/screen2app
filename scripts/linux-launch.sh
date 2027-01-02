#!/bin/sh
# screen2app editor for Linux. Runs straight away with glibc 2.43 or newer (Fedora 44+); on an older system it runs
# in a Fedora 44 container (podman or docker) and draws the editor in a window on your desktop.
set -eu
here="$(dirname "$(readlink -f "$0")")"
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

size="${SCREEN2APP_SIZE:-1500x860}"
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
    weston --backend=x11 --width=${size%x*} --height=${size#*x} --socket=wl-s2a >/tmp/weston.log 2>&1 &
    sleep 5
    cd /app && WAYLAND_DISPLAY=wl-s2a GDK_BACKEND=wayland ./run"
