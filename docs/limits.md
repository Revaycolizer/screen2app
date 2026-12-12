# Limits

What the generator does not do today. Each line holds for the current code.

## Targets and platforms

- Verified on web only. The one target is `one`. One also builds for iOS, Android and macOS, and for Windows on a Windows host, but the generated apps have not been built or checked on those yet. Linux is not available: the pinned One release reports no Linux build support, although `--target linux` appears in its help.
- Phone frames only: a design with `frame` other than `phone` is rejected.

## Parts

- Absolute placement as drawn in Canvas. Text at 200% size does not reflow and can overflow its box.
- Six kinds have no component and render as a labelled `Unsupported` box with the part's size:
  `splitButton`, `fabMenu`, `navRail`, `carousel`, `datePicker`, `timePicker`. The other 31 kinds
  of `src/core/kinds.ts` are drawn (`oneSupportedKinds()` lists them).
- Parts are checked roughly: the kind name, a string label, unique ids and links to real screens
  (`back` or a screen id) are validated. Sizes, variants, icon names and colours are not.
- No action model: a part can navigate (`action`, `actions`) and a form can submit. Nothing else
  (no state, no custom handlers); edit the generated code for that.
- Only `textField` takes `x-validate`.

## Assets and fonts

- No asset fetching. Images are not downloaded or embedded; an `image` part keeps its `src` as given.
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
- The lists use an in-memory mock backend (`+api.ts`), not a real service.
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
