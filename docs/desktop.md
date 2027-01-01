# The desktop window

A native build (`--native android`, which also builds for Linux) opens as a window. By default it is titled with the design's title, and it opens at the phone's size for a phone-only design, or at 1120 × 760 for a design with a Large layout or containers. The design can change both, and add menu commands with shortcuts.

```json
"desktop": {
  "title": "Pantry Desk",
  "size": [1000, 700],
  "commands": [
    { "label": "Add item", "shortcut": "Mod+N", "to": "add" },
    { "label": "Settings", "shortcut": "Mod+,", "to": "settings" },
    { "label": "Back", "shortcut": "Alt+Left", "to": "back" }
  ]
}
```

In the editor, click an empty part of the canvas so nothing is selected: **Desktop window** is in the panel on the right. Edit the title, width and height, or add commands. A text box takes the edit when you press Enter or leave it, and a value that is not valid is refused with the reason in the status bar.

## Rules

- `title`: 1 to 80 characters. `size`: `[width, height]`, whole numbers from 240 to 4000. Leave either out for the default.
- A command has a `label` (1 to 40 characters), a `shortcut` and `to`, a screen id or `"back"`. At most 12 commands, and no two with the same shortcut.
- A shortcut is one to three of `Mod`, `Ctrl`, `Alt`, `Shift`, each once, then a key: a capital letter, a digit, a punctuation key, `F1` to `F12`, or `Left`, `Right`, `Up`, `Down`, `Enter`, `Escape`, `Tab`. `Mod` is Control on Linux.
- A command goes to its screen with a fade, or goes back.

## What is generated

`routes/_desktop.ts` (title and size, always, for a native build), and with commands `routes/_commands.ts` and `native/commands.tsx`, which handles each command. A web build gets none of them. On Android the commands do nothing visible.

## Not done

- The menu bar: One lists the commands as menu entries on Linux, but I could only run the app in a nested window without a desktop menu, so that part is not confirmed. The shortcuts are.
- A macOS build (it needs an Apple Silicon Mac).
- More than one window, and window options such as a borderless title bar.
