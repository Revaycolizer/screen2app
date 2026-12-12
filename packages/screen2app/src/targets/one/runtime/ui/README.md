# UI kit (One target runtime)

One small React component per Canvas part kind, written with plain HTML elements and inline
styles so they run on One (web and its native engine). Colors come only from `--md-<role>`
theme variables, corner sizes from `--md-shape`, fonts from `--md-font` / `--md-icon-font`,
so any design's generated `theme/theme.css` restyles the whole kit. Components take data and
callbacks as props; they ship no UI copy and make no network calls.

| kind | component | kind | component |
|---|---|---|---|
| topAppBar | `TopAppBar` | textField | `TextField` |
| bottomNav | `BottomNav` | select | `Select` |
| tabs | `Tabs` | switch | `Switch` |
| listItem | `ListItem` | checkbox / radio | `Checkbox` / `Radio` |
| button / iconButton | `Button` / `IconButton` | slider | `Slider` |
| fab / extendedFab | `Fab` / `ExtendedFab` | dialog | `Dialog` |
| chip | `Chip` | box, bottomSheet | `Box` |
| card | `Card` | snackbar, divider | `Snackbar`, `Divider` |
| searchBar, image, badge | `SearchBar`, `Image`, `Badge` | progress | `LinearProgress`, `CircularProgress` |
| toolbar | `Toolbar` (hugs its icons, 48dp slots) | loadingIndicator | `LoadingIndicator` (`loadingShape.ts`, `loadingAnim.ts`) |
| map | `MapArt` (SVG city, theme roles) | camera | `Placeholder` |
| anything else | `Unsupported` | | |

`LoadingIndicator` morphs seven shapes (a port of Canvas's, MIT) on `requestAnimationFrame`; under
`prefers-reduced-motion` it shows the first shape still. `contained` puts it on a `primaryContainer` disc.
`LinearProgress` takes `width`, `wavy` (still sine) and `thickness` (2-16dp) like Canvas.

Helpers: `layout.tsx` (`Screen`, `Place`), `Feed.tsx` (paged list shell with loading, error +
retry, load more, `Sentinel` for infinite scroll on the web, breaker banner), `Form.tsx`
(`FormScope`, `useField`), `kit.ts` (tokens, variants, run corners), `Icon.tsx`.

## Usage

Import paths below (`./ui/...`) are as seen inside a generated app: this folder is copied into
the app as `ui/` (source files only; this README is not copied).

```tsx
import { Screen, Place } from "./ui/layout.tsx";
import { TopAppBar } from "./ui/TopAppBar.tsx";
import { Button } from "./ui/Button.tsx";

export default function Home() {
  return (
    <Screen id="home" bg="surface" height={892} length={892} label="Home">
      <Place id="g1" frameW={412} x={0} y={0} w={412} axis="x">
        <TopAppBar part="bar" label="Recipes" icon="menu" />
      </Place>
      <Place id="g2" frameW={412} x={16} y={120} w={380} axis="x">
        <Button part="save" label="Save" icon="check" width={380} onPress={() => save()} />
      </Place>
    </Screen>
  );
}
```

```css
:root { --md-primary: light-dark(#116A5E, #6CD9C5); --md-shape: 1; --md-font: Roboto, sans-serif; }
```

Every component sets `data-part` and `data-testid` to its `part` prop. Copy the folder into any
One or React app and generate (or hand-write) the theme variables. Reuse is tested in
`tests/boundaries.test.ts` and by two different designs that share these exact files.
