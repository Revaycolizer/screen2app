# Choosing how a part is built

Every part is drawn by our own kit (Material 3 look) unless its design item says otherwise:

```json
{ "id": "notify", "kind": "switch", "label": "Notify me", "source": "one" }
```

`"source": "one"` draws that part with One's own control from `one/ui`, skinned from the design's theme. Without `source` (or with `"kit"`) nothing changes.

## What you get

The One version looks the same as the kit's: each one was compared with the kit's on Linux, pixel for pixel, and on an Android emulator, with no differences. So the editor's canvas, which draws the kit's version, shows what the app will look like. What changes is behaviour that One supplies: its keyboard handling, focus and screen-reader support.

| kind | One control |
|---|---|
| `switch` | `Switch` |
| `checkbox` | `Checkbox` |
| `radio` | `RadioGroup` and `Radio` (radios with the same group still exclude each other) |
| `slider` | `Slider` |
| `button` | `Button` (submit, toggle and double-press behave as in the kit) |
| `textField` | `Input` (not a field with `x-validate`: those use the kit) |
| `toolbar` | `Toolbar` (arrow keys move between its buttons) |
| `accordion` | `Accordion` (arrow keys move between the sections; one section open at a time) |

## Kinds with no One version

A bad `source`, or `"one"` on any other kind, is a design problem naming the kinds that do have one.

- `datePicker`, `timePicker`: One's `DateField` opened no picker on Android; the kit's field opens the system picker.
- `tabs`: One's `Tabs` on Android ignores part of the skin (the tabs bunch up, the text weight and colour differ, the indicator is a short stub), so it would not match the kit or the canvas.
- `select`: the kit draws the platform's own dropdown arrow, which a One version could not match on the canvas.
- `listItem`, `linearProgress`: the kit's versions already carry the same accessibility markup, so One's would add nothing.
- `circularProgress`, `loadingIndicator`: One has only an indeterminate spinner with a different look.
- `dialog`, `snackbar`: the kit draws these as parts on the screen; One's are overlays opened from code.

Everything else (`card`, `chip`, `fab`, `topAppBar`, `bottomNav`, `navRail`, and so on) has no One counterpart.
