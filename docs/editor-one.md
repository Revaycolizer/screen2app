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
bun packages/editor/bin/prepare.ts        # writes one/icon-font.css and the embedded generator files (not committed)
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
- **Theme.** The window and the phone have the light and dark switch; the choice is kept with One.Storage.

## Files that differ by platform

One picks `name.web.ts` on the web and `name.ts` everywhere else. The browser editor bundles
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

## Files and export without the Bun server

A window or a phone has no server, so `store.linux.ts` and `store.android.ts` keep designs in the app's own
folder (`~/Documents/screen2app` on Linux, the app's Documents/designs on Android). The file name in the top
bar opens the Projects list.

Export creates a zip of the whole One project (the generator runs inside the app):

- Linux: `~/Documents/screen2app/<name>.zip`.
- Android: `Download/<name>.zip` (public Downloads). If Android refuses that write, the zip stays in the app's
  `Documents/exports` and the share sheet opens instead. Checked on an emulator: `unzip -t` clean, 73 files.

## Projects, settings and the window title

File menu (and the command bar): New project (asks for a name, makes `<name>.json` with that title), Open project
(the Projects list), Rename project, Project settings, Save, Export. The window title is the project's name, with a
dot while there are unsaved changes. Project settings holds the name and the colour variables
(see `docs/colors.md`). The browser editor keeps one file, so it has Project settings but no New project.

## Phone layout

Under 760 px wide (a phone, or a narrow browser) the editor shows one pane at a time: a bar along the bottom
switches between Layers, Canvas and Properties, and has Preview and Commands. Wider windows are unchanged.

## Checked, and not done

Checked by hand (emulator and a Linux window, with screenshots):

- Android: the phone layout; the Insert picker; adding a part; tapping a part selects it and tapping empty
  canvas deselects it (the drawn screens take no touches themselves, so a tap on a Select does not open it);
  dragging the selected part by its outline moves it and marks the design unsaved; the dark and light switch
  from the command palette, kept after a restart, drawn screens stay light; Export writes the zip to Downloads
  (pulled with adb, `unzip -t` clean, 73 files).
- Linux window: icons draw as glyphs; the dark switch turns the chrome dark and leaves the drawn screens light;
  a mouse drag of the add button moves it and marks the design unsaved; the window keeps the three-pane
  layout (the phone layout freezes One's Linux window, so `useCompact.linux.ts` is always false).

Not working, and why:
- **Ctrl+wheel zoom in the window.** One's wheel events carry no Ctrl state and the pinch recognizer's wheel
  option did nothing on Linux. Zoom with the buttons, Ctrl+= and Ctrl+-.
- **Pinch zoom on the phone.** A two-finger gesture injected on the emulator did not change the zoom. Use
  Commands, then the zoom commands, or the fit button.
- **Layers tree drag-reorder** is browser-only (`treeDnd` has no window version).
