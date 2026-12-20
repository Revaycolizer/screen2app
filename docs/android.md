# Android

## What it is

With `--native android` the generated One app builds and runs on an x86_64 Android emulator with 16 KB pages. Pantry
(checked on the final runtime), Trailhead and Ledger were built and looked at, with the ARM64 build (`--target android`), which that image ran. You get the layout, theme, icons, paged rows and validated forms
([android-forms.md](android-forms.md)); what is not faithful yet is in [limits.md](limits.md). Checked only by hand on that emulator.

## Requirements

- A Linux x86_64 host and the pinned One binary (`bun run install:one`).
- An Android SDK, used read-only, with `ANDROID_HOME` and `ANDROID_SDK_ROOT` exported.
- An x86_64 emulator image and `adb` on `PATH`.
- Targets: arm64 is the device default (`--target android`) until One fixes its android-x86_64 runtime; use
  `android-x86_64` only after that. x86_64 was seen to abort at launch on the tested image (16 KB pages; cause
  unproven); not checked on a 4 KB image or a real device.

## Generate

```sh
node packages/screen2app/bin/screen2app.ts examples/pantry/design.json --out out/pantry-android --target one --native android --page-size 2
```

Load more shows only when the list has more rows than the page size, so use a small `--page-size` for the sample rows.

## Build

```sh
cd out/pantry-android && bash ../../scripts/one.sh build --target android
```

The first build is slow. The APK lands at `.one/native/android/app.apk` inside the app folder (`.one/native/android-x86_64/app.apk` for x86_64).

## Run

Start the emulator headless with your own virtual device name:

```sh
emulator -avd <avd> -no-window -no-audio -gpu swiftshader_indirect
adb install -r <apk>
adb shell monkey -p <android-id> -c android.intent.category.LAUNCHER 1
adb exec-out screencap -p > shot.png
```

Play images ask to allow USB debugging on each cold boot: approve it without ticking Always allow. A new build
over an old one may need `adb uninstall <android-id>` first. When done: `adb uninstall <android-id>`, `adb emu kill`.

Side by side with the web build (shots, flat colour points, glyphs, text; not every row re-shot after the last fixes): Trailhead 9 screens or states: 0
faithful, 9 close, 0 wrong; Ledger 11 screens: 2 faithful, 9 close, 0 wrong. Close means layout and colours match and only the differences below show.
After bottom anchoring, re-checked rows: Ledger home, categories, search-error, add-invalid and settings-sheet equal the earlier shots in the content crop (0.000 %),
settings 0.678 % (slider state, a Cancel focus ring); Trailhead explore and record equal, trail-detail equal (scrolled 0.180 %, serif button labels). Pantry: 6 re-checked rows: 2 faithful, 4 close, 0 wrong (home, detail, add, settings), on the final runtime. Matching: glyphs, theme colours, rows, paging, the FAB, the bottom nav, the frame below the status bar, outlines, progress rings and bars, selects
(native list), sliders (tap and drag). Dark mode: checked on Pantry in an earlier run, not on Trailhead or Ledger.

Known differences from web:

- Shadows: `box-shadow` draws on the add button, dialogs and the elevated card (checked by pixel comparison on Pantry; the card needed its outer clip removed, see `Card.replace.tsx`). Not checked: toolbar, elevated buttons, and shadows on snackbars and the control pill (seen on Trailhead, not measured). Trailhead's Record button changed around its edge in a pixel comparison with the earlier build.
  Earlier One releases drew none of the shadow spellings tried: CSS box-shadow (string, object, rgba, color-mix), filter drop-shadow, React Native shadow props and elevation.
- On a phone taller than the design frame, the bottom nav, FAB, snackbar, a full-width box sheet with its contents and any part within 8 dp of the frame bottom are anchored to the bottom edge of the phone, each shifted by the same extra inset so spacing is kept; the screen colour fills the height.
  A sheet drawn as a box rides with the bar below it. A screen that scrolls keeps its design positions (the Trailhead detail page), as does a short phone; dialogs keep their design y, as do full-height or tall parts.
  Three-button navigation lifts the nav by the extra inset and a band stays under it (not measured); rotation and short phones: not measured on a device. Widths stretch to the phone width.
- The loading indicator is static. `document.startViewTransition` exists and resolves, but no intermediate frame showed in screenshots about 0.4 s
  apart, so the swap looks instant (a shorter animation is not excluded).
- The select caret is the filled drop-down arrow; web draws a chevron.
- Settings sheet: web shows a focus ring here (most likely `:focus-visible`, as proven for the dialog's first button; the sheet draws no border and is
  focused on open); Android has no focus-visible state, and a focus ring may or may not show there depending on how the screen was opened; not explained. Placeholder, checkbox, switch and radio labels use the inherited sans face (source-read, not observed).

## Flags

| flag | default | rule |
|---|---|---|
| `--native android` | none | only `android` is accepted; absent means the web output, unchanged |
| `--app-name` | the design title | text; needs `--native` |
| `--android-id` | `dev.screen2app.<slug>` | `<slug>`: lowercase letters and digits of the title, dashes removed, `app` added before a leading digit or after a Java keyword; a title with none needs `--android-id`. At least two segments, each starts with a letter, no Java keyword; needs `--native` |
| `--data-url` | none | `http` or `https` base URL, no credentials, query or fragment; needs `--native` |
| `native.dataUrl` (design field) | none | same as `--data-url`; the flag wins; ignored without `--native` |

Designs with validated forms work: see [android-forms.md](android-forms.md). Full flag list: [cli.md](cli.md).

## Data modes

- Sample (default): the app uses bundled rows from the design, with the same rows and the same cursor, retry
  and breaker behaviour as the web mock endpoints.
- `--data-url` (or `native.dataUrl`): the app calls `<url>/api/lists/<id>`. The host must serve that route;
  the web build of the same design does. From an emulator the host machine is `10.0.2.2`, or use `adb reverse`.
  Plain `http` worked through `adb reverse` on that image; other hosts may block cleartext: prefer `https`.
- If the server stops, the list shows "Could not load more" and Try again, which recovers once it is back.

The flag wins over the design field. The mode is chosen at build time.

## Icons

Icons are drawn with the Material Symbols font that One bundles into the native runtime: offline, no URL
fetch. All glyphs ship inside the runtime (not a subset); the design's names are the only ones referenced. An icon name that is not a Material Symbols name warns when you generate (stderr, exit 0)
and still draws nothing visible on Android.

## Web build

A `--native` app's web build still works: the platform switch picks the web parts, with the sample rows unused.
