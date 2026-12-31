# Responsive screens

A screen can have two layouts: the Phone layout (the screen itself) and a Large layout for bigger windows.
The generated app shows the Large layout when the window is 768 px wide or more, and the Phone layout below
that. This works the same on Web, Linux and Android, because all of them run the same generated screens.

## In the design file

A frame with `of` and `size` is the Large layout of another screen. It is not a screen of its own: it has no
route, nothing can link to it, and its name, note and swipe come from the screen it belongs to.

```json
{
  "frames": [
    { "id": "home", "name": "Pantry", "x": 0, "y": 0 },
    { "id": "home-large", "name": "Pantry (large)", "of": "home", "size": "large", "x": 0, "y": 1000, "w": 1280, "h": 800 }
  ]
}
```

| field | meaning |
|---|---|
| `of` | id of the screen this is the Large layout of (a screen, not another Large layout) |
| `size` | `"large"` (the only size) |
| `w`, `h` | the design size in dp; 1280 x 800 when left out |
| `length` | scrollable content length, as for any screen |

Parts and lists belong to a layout by position, as they do for screens: a group whose centre is inside the
Large frame is part of the Large layout. Part ids are unique in the whole file, so a part drawn in both layouts
needs two ids. A screen has at most one Large layout.

## Starting from the phone layout

In the editor, "Add large layout (copy of phone)" adapts the Phone layout instead of copying it as it is: the
bottom bar becomes a `navRail` down the left edge, bars span the room beside it, lists and forms get a 640 dp
column centred in that room, and a floating add button moves to the right edge. It is a starting point; every
part is an ordinary part you can move and resize.

## What the app does

- Positions are percentages of the design width, so a layout scales between its design width and a narrower
  window. The Large layout is capped at its design width and centred in a wider window.
- A part has its own width (`size`), as in the Phone layout: set `size` to the frame width for a bar that spans it.
- The pre-rendered page holds both layouts and a media query shows the right one, so nothing flashes. After the
  page is live only the layout in use stays on screen, and resizing across 768 px switches it.
- Each layout is a complete subtree: a Large layout with inputs has its own form and sends to the same
  `/api/forms/<screen>` endpoint. Typed values do not carry over when the window is resized across the breakpoint.
- A design without a Large layout generates exactly what it did before.

## Limits

- A Large layout cannot hold `x-validate` fields: the server checks a form by the Phone layout's part ids.
  The generator refuses the design and names the part.
- The generated flow tests walk the Phone layout. The Large layout is built and checked, not walked.
- There are two sizes. A tablet size between them is not supported.
- Android phones are always below 768 dp; the Large layout on an Android tablet has not been run on a device.

The [editor](../packages/editor/README.md) draws both layouts and switches between them.
