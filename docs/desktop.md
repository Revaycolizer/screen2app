# The desktop window

A native build (`--native android`, which also builds for Linux) opens as a window. By default it is titled with the design's title, and it opens at the phone's size for a phone-only design, or at 1120 × 760 for a design with a Large layout or containers. The design can change both, and add menu commands with shortcuts.

```json
"desktop": {
  "title": "Pantry Desk",
  "size": [1000, 700],
  "menu": "Go",
  "commands": [
    { "label": "Add item", "shortcut": "Mod+N", "to": "add" },
    { "label": "Settings", "shortcut": "Mod+,", "to": "settings" },
    { "label": "Back", "shortcut": "Alt+Left", "to": "back" }
  ]
}
```

The commands become a menu bar under the window's title, with each entry's shortcut printed beside it. Choosing one, or pressing its shortcut, goes to its screen.

In the editor, click an empty part of the canvas so nothing is selected: **Desktop window** is in the panel on the right. Edit the title, width and height, the menu's name, or add commands. A text box takes the edit when you press Enter or leave it, and a value that is not valid is refused with the reason in the status bar.

## Rules

- `title`: 1 to 80 characters. `menu`: the menu's name, 1 to 30 characters (default `Go`). `size`: `[width, height]`, whole numbers from 240 to 4000. Leave either out for the default.
- A command has a `label` (1 to 40 characters), a `shortcut` and `to`, a screen id or `"back"`. At most 12 commands, and no two with the same shortcut.
- A shortcut is one to three of `Mod`, `Ctrl`, `Alt`, `Shift`, each once, then a key: a capital letter, a digit, a punctuation key, `F1` to `F12`, or `Left`, `Right`, `Up`, `Down`, `Enter`, `Escape`, `Tab`. `Mod` is Control on Linux.
- A command goes to its screen with a fade, or goes back.

## What is generated

`routes/_desktop.ts` for every native build: the title and size, and with commands their declarations and the menu (One reads a menu's entries from the commands declared in this same file). `native/commands.tsx` handles each command. A web build gets none of it. On Android the commands do nothing visible.

## Not done

- A macOS build (it needs an Apple Silicon Mac) and a Windows build (it needs Windows x64). The menu declaration is the one One documents for macOS too, but only Linux was run.
- More than one window and window options such as a borderless title bar.
