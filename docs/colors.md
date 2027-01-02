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
