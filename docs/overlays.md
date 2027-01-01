# Parts that a press opens

A dialog, menu, popover or sheet sits on the screen where you draw it, and is hidden in the app until a press opens it.

In the editor, select the part that should open it (a button, an icon button, a list item, a menu entry, a navigation item), and under **Goes to** choose `Open menu`, `Open sheet` and so on. Nothing else is needed.

In the file, the link names the part instead of a screen:

```json
{ "id": "more", "kind": "iconButton", "icon": "more_vert", "action": { "open": "actions-menu" } }
```

| kind | what it is | what you set |
|---|---|---|
| `menu` | a short list of actions on a raised panel | entries (label, icon, where each goes), width |
| `popover` | a small card with a title and a line of text | title, text, width |
| `sheet` | a panel with a handle, a title, text and actions | title, text, actions, width |
| `dialog` | as before | as before |

## How it behaves

- Open, the part is drawn where you placed it, above a dimmed screen. A tap on the dimmed screen closes it, and so does pressing a button inside it (a menu entry or a sheet action). An entry that goes to a screen goes there.
- A part that no press opens stays drawn as a plain part, as before.
- Deleting an openable part removes the links that opened it. The checker refuses a link that opens a part that does not exist or is not one of these four kinds.
- The editor draws these parts open, so you can see and place them.

## Not done

A menu does not attach itself to the button that opened it, and a sheet does not pin itself to the bottom of the screen: place them where they should appear. Attaching them is a later step.
