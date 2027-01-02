# Your own components

A part can be a component you wrote. Put the file beside the design, declare its props, and use it like any other part.

```
my-app/
  design.json
  components/
    Rating.tsx      exports `Rating`
    Star.tsx        any helper it imports
```

## 1. Write the component

The file is `components/<Name>.tsx` and exports a component called `<Name>`. It receives `part` (the part's id: put it on the root as `data-part={part}` so regenerating keeps your edits by id) and the props you declare.

```tsx
import { useState } from "react";

export function Rating({ part, stars = 5, title = "Rate it" }: { part: string; stars?: number; title?: string }) {
  const [n, setN] = useState(0);
  return (
    <div data-part={part}>
      <b>{title}: {n}</b>
      {Array.from({ length: stars }, (_, i) => <button key={i} onClick={() => setN(i + 1)}>{i < n ? "★" : "☆"}</button>)}
    </div>
  );
}
```

It can use hooks, other files in `components/` (import them with a relative path, like `./Star.tsx`), and One's controls (`import * as UI from "one/ui"`). The whole `components/` folder is copied into the app (text files only: `.ts`, `.tsx`, `.js`, `.jsx`, `.css`, `.json`, `.svg`; at most 200 files and 2 MB).

## 2. Declare it in the design

```json
"components": {
  "Rating": {
    "size": { "w": 200, "h": 64 },
    "props": {
      "stars": { "type": "number", "default": 5, "label": "Stars" },
      "title": { "type": "text", "default": "Rate it" },
      "tint":  { "type": "color", "default": "#1a73e8" },
      "live":  { "type": "boolean", "default": true, "label": "Tappable" },
      "mode":  { "type": "choice", "options": ["star", "heart"], "default": "star" }
    }
  }
}
```

Prop types: `text`, `number`, `boolean`, `choice` (with `options`), `color` (`#rrggbb`). A prop name starts with a lowercase letter and is not `part`, `key`, `ref` or `children`. `size` is the part's default size in dp; a part can override it with its own `size` and `size2`.

## 3. Use it

```json
{ "id": "quality", "kind": "custom:Rating", "label": "", "props": { "stars": 5, "title": "Quality" } }
```

In the editor it is in the Insert menu under **Your components**, and its inspector shows one control per declared prop. A prop you do not set gets its default; a prop with neither is not passed. A `false` is passed as `false`, so a component that defaults to true can be turned off.

## What the checks do

- The design is refused, naming the part, when it uses a component it does not declare, sets a prop the component does not declare, or sets a value of the wrong type.
- Generating stops, naming the fix, when `components/<Name>.tsx` is missing or does not export `<Name>`. The editor lists a missing file under Problems (it looks again when you return to the window, and on save).
- A component that uses `window`, `document`, `localStorage` or `navigator` gets a warning: those do not exist on Android and Linux. Keep them inside an effect, or put the code in `<Name>.web.tsx`.
- A part of your own has no `source`: it is drawn by its file.

## Not done

The editor draws a labelled box with the values you set, not the running component; the real one appears in the app. Props are declared by hand in the design file.

Colour variables (named colours any component can use) are in [colors.md](colors.md).
