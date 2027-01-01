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
- **Layers tree.** Dragging rows to reorder them is browser-only for now.
- **Theme.** The window is light only.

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

## Not done yet

Android and touch input (issue 51). Saving and export without the Bun server.
