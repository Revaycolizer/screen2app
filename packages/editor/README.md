# @screen2app/editor

A local design editor. It opens a screen2app `design.json` in the browser, draws every screen with the
generator's own UI kit (so the canvas is what the app will look like), lets you edit it, and exports the One app.

## Run it

You need [Bun](https://bun.com) and a clone of this repository (the editor is not published to a registry).

```sh
bun install                                   # once, from the repository root
cp examples/pantry/design.json my-design.json # Save writes the file in place: work on a copy
bun run editor my-design.json
```

It prints `http://127.0.0.1:<port>/`; open that address in your browser. With no file it opens `design.json` in the
current folder. Stop it with `Ctrl+C`.

| flag | what it does |
|---|---|
| `--port N` | use this port (default: a free one). If it says the address is in use, an earlier editor is still running: stop it or pick another port |
| `--icon-font-css URL` and `--icon-font-family NAME` | the icon font, so icons are drawn and not shown as words |
| `--font-css URL` | the text font |

With the fonts the examples use (they load from Google Fonts, so this needs a network; nothing else does):

```sh
bun run editor my-design.json \
  --icon-font-css "https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined" --icon-font-family "Material Symbols Outlined" \
  --font-css "https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap"
```

The font flags are the generator's own, so pass the same ones to both and the canvas and the exported app use the same
fonts. Bun bundles the browser code in memory when it starts and writes nothing to disk, so after you change the
editor's own code, stop it and start it again.

## What you can do
Select a part on the canvas or in Layers, edit its content in the inspector, drag it to move its group, insert
any supported kind, duplicate, delete, undo and redo (typing and dragging undo as one step), zoom, and save.
Keys: `Ctrl+S` save, `Ctrl+Z` / `Ctrl+Shift+Z` undo and redo, `Ctrl+D` duplicate, `Delete` remove, `Esc` deselect,
`Ctrl+=` / `Ctrl+-` zoom.

A part that holds a list (a navigation bar, tab row, toolbar or select) has an items section to rename, re-icon, add and
remove entries. A part that can be pressed has a "Goes to" section: pick a screen (or Back) and how it opens, for the
whole part, a top bar's icons, or each navigation item.

Each screen has a Phone layout and, optionally, a Large layout (the `Phone | Large` switch in the left panel, or
`Ctrl+K`). Both are drawn on the canvas, so one design can be checked at both sizes; see
[responsive screens](../../docs/responsive.md).

A screen built from containers (`root` in the design file) is drawn at the size picked in the left panel, Phone, Tablet or
Desktop, with the same rules the export writes, and its layers are a tree of containers.

- **Start one:** "Make responsive with containers" in the right panel (or `Ctrl+K`) turns a screen laid out by position into
  a column of rows with every part kept; the button next to "+" in Screens adds an empty responsive screen.
- **Edit:** click a container, group or part in the tree or on the canvas. Settings (gap, padding, align, justify, columns,
  wrap, width, height, max width) are set for "All sizes" or "Tablet and up" / "Desktop and up"; "Shown on" hides it at a size.
- **Arrange:** drag rows in the tree (top quarter = before, bottom = after, middle = inside a container), or use Earlier,
  Later, Wrap in row/column/grid and Ungroup. An impossible move leaves the design alone and says why in the status bar.
- **Size switch** (Phone, Tablet, Desktop) in the top bar draws and edits the current screen at that window size. On a
  phone-only screen, Tablet and Desktop offer to make it responsive first (Undo reverts it).
- **Preview** shows one screen alone, as large as fits (true size when there is room). Pick the screen and the window size
  (Phone, Tablet, Desktop; or Phone and Large for a screen with a Large layout) in the bar at the top of the preview.
- Insert puts a new part in the selected container; delete, duplicate and undo keep the tree valid.

## Export
Export writes the same files `screen2app design.json --target one` writes for the same flags, next to the
design file, plus the `.base` copy the merge command needs. Pick Android in the dialog for `--native android`.
Export again into a folder this tool made and your hand edits stay: the design changes are merged in with the
merge command's rules, and conflicts are named in the dialog and marked in the files.

## Limits
- The design is saved as plain JSON with two-space indent, so a hand-formatted file is reformatted on first save.
- Move works on a group, so every part of that group moves together; resize and new groups are not drawn yet.
- It binds 127.0.0.1 only and refuses other hosts and origins; it reads and writes only the design file and the export folder.
- If an edit makes the design invalid, the last valid drawing stays and Problems lists why; Export is off until fixed.

The same editor also runs as a One app (web and a Linux window): [docs/editor-one.md](../../docs/editor-one.md).
