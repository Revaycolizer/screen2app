# Limits

What the generator does not do today. Each line holds for the current code.

## Targets and platforms

- The one target is `one`. No automated test runs the app on Android. Android: Pantry, Trailhead and Ledger build with the ARM64 `--target android` and run on an x86_64 emulator, checked by hand with screenshots; no real device. iOS, macOS and Windows are not checked. Linux: `--target linux` builds and the app runs in a Fedora container under Wayland (window about 960 px), with its icons drawn from the font bundled in every `--native` build. Not run on a real desktop.
- Android: see [docs/android.md](android.md).
- Phone frames only: a design with `frame` other than `phone` is rejected.

## Android

- Validated forms work: see [android-forms.md](android-forms.md). URL data mode is not
  device-checked; the busy look of the submit button was not captured; `aria-invalid` and `aria-required` are not
  confirmed in the accessibility tree and TalkBack was not run.
- Not faithful yet: toolbar and elevated-button shadows are unchecked on Android, and snackbar and control-pill shadows were seen on Trailhead but not measured (the add button, dialogs, the elevated card and Trailhead's Record button draw theirs); the loading indicator is static; web's focus ring on the dialog's
  first button (`:focus-visible`) and most likely on the settings sheet is missing, as Android has no focus-visible state (a focus ring may or may not show; not explained); the select caret is a filled arrow, not a chevron;
  the search placeholder and the checkbox, switch and radio labels use the inherited sans face (source-read, not observed).
- View Transitions: `document.startViewTransition` exists and resolves, but no intermediate frame showed in
  screenshots about 0.4 s apart, so the swap looks instant (a shorter animation is not excluded).
- Tabs do not scroll on Android: more tabs than fit the frame are clipped (web still scrolls). The top bar of a
  long screen scrolls away instead of staying pinned.
- Bottom anchoring on a taller phone: three-button navigation, rotation and short phones are not measured on a device; see [android.md](android.md).
- Glyph colours drew correctly in the Trailhead and Ledger screens that were checked.
- An icon name that is not a Material Symbols name warns at generate time (stderr, exit 0) and draws nothing visible.
- State is not kept after a force stop.
- Pantry, Trailhead and Ledger were built and checked on the emulator (Pantry on the final runtime: 6 re-checked rows, 2 faithful, 4 close, 0 wrong); their screens are close to web, see [android.md](android.md).
- arm64 is the device default (`--target android`) until One fixes its android-x86_64 runtime. x86_64 was seen to abort at launch on the tested image (16 KB pages); not checked on a 4 KB image or a real device.
- Cleartext `http` worked through `adb reverse` on one image; other hosts and devices may block it: prefer `https`.
- Nothing is checked on iOS, macOS or Windows.

## Parts

- Absolute placement as drawn in Canvas. Text at 200% size does not reflow and can overflow its box.
- Three kinds have no component and render as a labelled `Unsupported` box with the part's size:
  `splitButton`, `fabMenu`, `carousel`. The other 35 kinds
  of `src/core/kinds.ts` are drawn (`oneSupportedKinds()` lists them).
- Parts are checked roughly: the kind name, a string label, unique ids and links to real screens
  (`back` or a screen id) are validated. Sizes, variants, icon names and colours are not.
- No action model: a part can navigate (`action`, `actions`) and a form can submit. Nothing else
  (no state, no custom handlers); edit the generated code for that.
- Only `textField` takes `x-validate`.

## Assets and fonts

- No asset fetching. Images are not downloaded or embedded; an `image` part keeps its `src` as given.
- On Android the icons come from the font One bundles; the Google Fonts links are web only.
- Icon and text fonts are loaded from the stylesheets you pass (`--icon-font-css`, `--font-css`; the
  examples use Google Fonts) by the browser at run time, so an offline browser falls back to system fonts.

## Navigation

- Screen changes made through the generated `go` use View Transitions (slide, fade, expand). The
  browser's own back button bypasses it and swaps instantly. A browser without View Transitions
  navigates instantly too. `prefers-reduced-motion` turns movement off.
- Swipe gestures are not generated.

## Running the tool

- The bin is a `.ts` file. Node runs `.ts` only outside `node_modules`, and this needs the Node in
  `engines`. An install of `screen2app` from a registry would not run: clone the repository.
- The lists: web uses an in-memory mock backend (`+api.ts`), not a real service. Android uses bundled sample rows, or `--data-url`.
- Merge: an element whose `part=` is not on the first line merges as plain text.
- Two runs on one `--out` at once are not supported.

## The One installer

`bun run install:one` (Node: `npm run install:one`) downloads the installer script, then checks its
sha256 against the committed pin in `.one-installer.sha256` before it runs anything. A mismatch stops with a message and runs nothing.
Re-pin on a version bump (after reading the new installer): put the new number in `.one-version`, then

```sh
curl -fsSL --proto '=https' --tlsv1.2 https://onestack.dev/install.sh | sha256sum | cut -d' ' -f1
```

and write that hash and `  one-install.sh` (two spaces, the file name the check reads) into `.one-installer.sha256`.

## Validation patterns

- A `pattern` in `x-validate` must be linear: no nested or overlapping quantifiers such as `(a+)+` or
  `(a|a)*`. The generator's nested-quantifier check is a heuristic: it catches the common shapes, not
  every pattern that backtracks badly. Write patterns you can read as one pass over the text.
- An accordion opens in place. On a screen laid out by position (not by containers) an open section is drawn over the parts below it, so give it room or build the screen from containers, where the parts below move down.
