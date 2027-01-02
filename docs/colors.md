# Colour variables

A design can name colours once and use them in any component. In the design file:

```json
"colors": { "brand": { "light": "#116a5e", "dark": "#6cd9c5" }, "accent": { "light": "#ff8800" } }
```

- A name is lowercase letters, digits and dashes, starting with a letter. `dark` is optional; the app uses it in dark
  mode (when the theme has both modes), and the light value otherwise.
- Each one is written to `theme.css` as `--color-<name>`, so a component's own styles can say `var(--color-brand)`.
- A colour prop of a component can be `"$brand"` instead of `#rrggbb`. The part gets `var(--color-brand)`, so it
  follows the variable. A prop that names a variable the design does not have is a problem.
- A design with no `colors` generates the same files as before.

In the editor: the left panel has a Variables tab (also View > Color variables, or the command bar) listing them: add,
rename in place (every use follows), set the light and dark values, delete (refused while a prop uses it). A
component's colour prop has a picker that switches between its own colour and a variable.

## Colours of a built-in part

A part can carry its own colours: `"colors": { "fill": "$brand", "ink": "#ffffff" }`. `fill` is the background, `ink`
the text and icons (for a switch, a slider or a progress bar, the accent). Each is `#rrggbb` or `$name`.

- A part only takes the colours it draws: an outlined button has an ink but no fill. Buttons, icon buttons, FABs,
  chips, cards, boxes and sheets, dialogs, menus, tabs, accordions, search bars, toolbars, list items, text, badges,
  snackbars, top app bars, bottom bars, fields, switches, checkboxes, radios, sliders, progress and dividers take
  colours. Popovers, images, maps and the camera do not yet, and a `colors` on them is a problem.
- The part is wrapped in `<Tint>`, which sets the theme roles it draws with (`--md-primary`, ...) for that part alone.
  It adds no box. A design with no part colours has no `<Tint>` and no `ui/Tint.tsx`.
- In the editor a selected part has a Colors section: Default, Own color, or Variable: name.
