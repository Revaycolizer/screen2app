# Android forms

Designs with validated forms (Ledger) generate with `--native android`, build with the ARM64
`--target android` and run on the emulator. Checked by hand on one emulator image: no real device,
no TalkBack run. Overview and flags: [android.md](android.md). Validation keywords: [validation.md](validation.md).

## Generate

```sh
node packages/screen2app/bin/screen2app.ts examples/ledger/design.json --out out/ledger-android --target one --native android --page-size 2
```

For Zod, Valibot or ArkType rules add `--validator standard-schema --schemas <file> --deps name@version,...`;
the design's `x-validate` must name entries of that file, so use `schemas/examples/standard-schema/design.json`
with its `schemas.ts` (Ledger's builtin keywords refuse it). With `--offline` the generator only prints the install
command: put the packages in the app folder's `node_modules` before the build. Without
`--validator` the builtin keywords run and the app has no extra dependency.

## What works

Checked on the emulator, Ledger Add screens:

- Next with an empty required field stays on the screen. The text turns red under the field, the border and
  label turn red, and focus moves to the first invalid field.
- A value that breaks a rule shows its message when the field loses focus (not before: seen on web; on Android it showed after leaving the field). Moving on with Next
  focuses the first invalid field of the step.
- A valid step moves on (Step 1, then Step 2, then Review).
- A server refusal (422) puts its message under the field it names and the screen stays put. In sample mode
  the app runs the server rules of the design in-process and answers the same way the web mock route does.
- Two quick taps on Next make one navigation.
- Select fields open the native list and keep the choice. Switches and checkboxes toggle. Sliders follow a
  tap or a drag of the finger. A parent that scrolls was not tried with a slider inside it.
- Each text field is exposed with its label, helper text, focus and clickable state.

## Keyboard

Only builtin number and integer fields get a numeric pad: decimal for numbers, numeric for integers, and only when
the rule's minimum is 0 or more. A number or integer rule with no minimum or a negative minimum gets the text pad, so a
minus can be typed (the `number` input mode gave no number pad on the tested phone; the text pad has the minus on its
symbols page). A numeric pad refuses letters, so a type error on such a field cannot be typed there.
Plain and standard-schema fields get the text pad, because a standard-schema rule is opaque to the generator.

Each text field shows Next, and the last text field shows Done (observed key labels; whether the key moves focus was
not measured). The keyboard covers the page and can hide the Next button: close it with its own control first. Back
leaves the screen, it does not close the keyboard.

## What differs from web

- The amount and date rules of the client run in the app; the sample route runs the server rules (the stricter
  limits), which is what makes the 422 path reachable.
- An error stays on screen after the value is fixed until the field loses focus or Next runs again.
- A field that was typed into starts empty when you return to it from the next step.
- The Review screen shows the sample row, not the values just typed.
- Save pops one screen (the design action is back), it does not return to Home.
- `aria-invalid` and `aria-required` are not visible in the accessibility tree dump, so they are not
  confirmed on Android. The error text is its own node and is not linked to its field there.
- The busy look of the submit button was not captured on a device. Only the single navigation was.

## Validators

- builtin: runs on Android.
- Zod, Valibot and ArkType through Standard Schema: all three bundle and run. An invalid amount, note
  length and date each showed the schema's own message, good values were accepted, and the 422 message
  reached the Amount field.

## Data mode

In sample mode (the default) the form posts to the rules inside the app. With `--data-url` the app posts to
`<url>/api/forms/<ident>`; the host must answer like the generated `+api.ts`, with a 422 as
`application/problem+json` and `errors: { field: message }`. URL data mode is not device-checked: it is
covered by the test suite only.

## Targets

arm64 is the device default (`--target android`). x86_64 was seen to abort at launch on the tested image. It was not
tried on a 4 KB page image.
