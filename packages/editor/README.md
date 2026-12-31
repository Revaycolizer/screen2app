# @screen2app/editor

A local design editor. It opens a screen2app `design.json` in the browser, draws every screen with the
generator's own UI kit (so the canvas is what the app will look like), lets you edit it, and exports the One app.

```sh
bun run editor examples/pantry/design.json
```

It prints `http://127.0.0.1:<port>/`. Bun bundles the browser code in memory at start-up; nothing is written
to disk and no network is needed except for the font links you pass. Flags: `--port N`,
`--font-css URL`, `--icon-font-css URL`, `--icon-font-family NAME` (the same as the generator's, so the canvas
and the export use the same fonts).

## What you can do
Select a part on the canvas or in Layers, edit its content in the inspector, drag it to move its group, insert
any supported kind, duplicate, delete, undo and redo (typing and dragging undo as one step), zoom, and save.
Keys: `Ctrl+S` save, `Ctrl+Z` / `Ctrl+Shift+Z` undo and redo, `Ctrl+D` duplicate, `Delete` remove, `Esc` deselect,
`Ctrl+=` / `Ctrl+-` zoom.

Each screen has a Phone layout and, optionally, a Large layout (the `Phone | Large` switch in the left panel, or
`Ctrl+K`). Both are drawn on the canvas, so one design can be checked at both sizes; see
[responsive screens](../../docs/responsive.md).

A screen built from containers (`root` in the design file) is drawn at the size picked in the left panel, Phone, Tablet or
Desktop, with the same rules the export writes, and its layers are a tree of containers. Click a container or a part to
select it; insert puts a new part in the selected container, and delete, duplicate and undo keep the tree valid. Changing
a container's settings is done in the design file for now.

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
