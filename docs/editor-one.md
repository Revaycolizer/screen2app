# The editor as a One app

`packages/editor/one` is the design editor as a One app. It uses the same code as `bun run editor`
(`packages/editor/src/client`), so the screens, parts, panels and look are the same.

| Where | How | Status |
| --- | --- | --- |
| Web | `bash scripts/one.sh dev` in `packages/editor/one` | Same pixels as the browser editor in a 19-step replay |
| Linux window | `bash scripts/one.sh build --target linux`, then run `.one/native/linux/run` | Works, with the differences below |
| Android | not built yet | |

The web build reads and saves the design through One's own server (`routes/api`), with the same
handler as `bun run editor`, so saving, export and Ask AI are the same. Start it with
`SCREEN2APP_FILE=design.json`.

A Linux window has no server of its own. It talks to the editor on this computer, and it carries its own
icon font (without one, icons are drawn as their names). Before building it:

```
bun packages/editor/bin/prepare.ts        # writes one/icon-font.css (the icon font as TrueType: Android cannot read woff2, Windows draws it as words) and the embedded generator files (not committed)
bun run editor design.json --port 4860
```

## Linux window: what was run with real mouse and keyboard

Select a screen or part, search the layers, Undo and Redo, Duplicate, Delete, Save, the command
palette, the Insert picker, the select and hand tools, zoom, dragging a part, the selection outline with
its toolbar, panning with the hand tool or Space, and the lists in the properties panel.

It has a menu bar (File, Edit, View, Tools) listing every command with its key.

## Differences from the browser

- **Keys.** A window cannot leave a key to a text field the way a page does, so a key a field types with
  would be taken from it. In the window, Insert is Ctrl+I, the select and hand tools are Ctrl+1 and
  Ctrl+2, and Delete is Ctrl+Shift+X. Escape, Ctrl+Z, Ctrl+Shift+Z, Ctrl+D, Ctrl+S, Ctrl+K, Ctrl+= and Ctrl+-
  are the same. Hints in the editor still show the browser keys.
- **Zoom.** Ctrl with the wheel does not reach the window: use Ctrl+=, Ctrl+- or the zoom buttons.
- **Layers tree.** Dragging rows to reorder them is browser-only for now (`treeDnd` has no window version).
- **Theme.** The window and the phone keep the light or dark choice with One.Storage.

## Files that differ by platform

One picks `name.web.ts` on the web, `name.android.ts` on Android and `name.ts` otherwise, but only for an import with no
extension (`from "./name"`); `from "./name.ts"` always gets `name.ts`. The browser editor bundles
with Bun, which does not know that rule, so `src/server/webSuffix.ts` applies it there.

| File | Web | Window |
| --- | --- | --- |
| `apiBase` | the page's own server | the editor on this computer (port 4860) |
| `useFontLinks` | links the design's fonts into the page | nothing (no page) |
| `treeDnd` | drag and drop in the layers tree | none |
| `iconFamily` | the family the page was told (`--icon-font-family`) | the embedded icon font |
| `boot` | applies the stored theme before the first paint | nothing |
| `shortcuts` | a key listener | One commands (`windowCommands.ts`, also the menu bar) |
| `Pick` | the browser's `<select>` | One's `Select` |
| `useWindowTitle` | the tab title | the window title (none on Android: `useWindow` needs a desktop window) |

## Files and export without the Bun server

A window or a phone has no server, so `store.linux.ts` and `store.android.ts` keep designs in the app's own
folder (`~/Documents/screen2app` on Linux, the app's Documents/designs on Android). The file name in the top
bar opens the Projects list.

Export creates a zip of the whole One project (the generator runs inside the app):

- Linux: `~/Documents/screen2app/<name>.zip`.
- Android: the zip is added to the public Downloads folder through MediaStore, which needs no storage permission
  (writing to `/Download` by path does not work on a phone: Android can accept it and keep nothing). The message
  says "Saved" only when Android reports the stored file at the right size; otherwise it says why, the share sheet
  opens, and a copy stays in the app's `Documents/exports`.

## Projects and the window title

File menu (and the command bar): New project (asks for a name, makes `<name>.json` with that title), Open project
(the Projects list), Rename project, Save, Export. The window title (the tab title in the browser) is the project's
name, with a dot while there are unsaved changes. In the browser the server keeps one open file: a new project is
a file beside it, and Save and Export follow the switch. The left panel's Variables tab holds the colour variables
(`docs/colors.md`).

## Phone layout

Under 760 px wide (a phone, or a narrow browser) the editor shows one pane at a time: a bar along the bottom
switches between Layers, Canvas and Properties, and has Preview and Commands. Wider windows are unchanged.

## Checked, and not done

Checked by hand, with screenshots, on the Android emulator and in a Linux window: the phone layout, adding and
selecting parts, dragging the selected part by its outline, the dark and light switch, the zip in Downloads
(`unzip -t` clean), New project, Rename, the Variables tab, and a component colour prop bound to a variable.

Not working:

- **Ctrl+wheel zoom in the window:** One's wheel events carry no Ctrl state. Use the buttons or Ctrl+=, Ctrl+-.
- **Pinch zoom on the phone:** the gesture never fired on the emulator. Use the zoom commands or fit.
- **Layers tree drag-reorder** is browser-only.

## Downloads

Each release (tag `v*`) carries the editor as an Android APK, built by `.github/workflows/release-editor.yml`; run the workflow by hand to also get the Linux package as an artifact (not in releases yet). Locally: `bash scripts/build-editor-app.sh android|linux`. The Linux package runs directly with glibc 2.43 or newer, and otherwise in a Fedora 44 container (podman or docker). The APK is arm64 and unsigned: allow installs from unknown sources.
