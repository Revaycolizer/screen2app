# @screen2app/motion

Route transitions on the View Transitions API: slide (4 directions), fade, expand, none, and back.
No dependencies, no framework, no product names. Copy the folder or import the package. The
numbers are pinned by a parity test under `tests/`.

| file | what it does |
|---|---|
| `spec.ts` | kinds, slide table (axis, enter, exit), timings, spring constants, default kinds |
| `spring.ts` | `springEasing(k, c, m)` -> `{ css: "linear(...)", ms }`, a damped spring sampled for CSS |
| `css.ts`, `cssrules.ts` | `motionCss({ motion, name, selector })` -> the stylesheet (tokens + rules) |
| `run.ts` | `createNavigator({ navigate, back, ... })` -> `go(to, kind?)` with the entry stack |

## Usage

```ts
import { createNavigator, motionCss } from "./packages/motion/index.ts";

// 1. write motionCss({ motion: "standard", name: "page", selector: "main.page" }) to a .css file
// 2. one navigator for the whole app; navigate/back are your router's calls
const nav = createNavigator({
  navigate: (to) => router.push(to),
  back: () => router.back(),
  screen: "main.page",                      // the element that animates
  onEvent: (e) => console.log(e),           // { t: "slide", dir: "forward", ran: true }
});
nav.go("/detail", "slide");  // forward, new screen slides in from the right
nav.go("back");              // replays the popped entry's transition, reversed
```

- `name` is the `view-transition-name` and `selector` finds the screen element; the defaults are
  `motion-screen` and `main`. Only that element animates, not the page around it.
- Tokens (all `--md-motion-*`): `ease`, `spring`, `move-ease`, `slide-ms` 420, `fade-ms` 300,
  `expand-ms` 360, `scale-in` .92, `scale-out` 1.06, `parked` .6. Override them in your CSS.
- `motion: "expressive"` moves slide and expand on the spring (`linear()` easing, duration = its
  settle time, about 510 ms); `"standard"` uses `cubic-bezier(0.2, 0, 0, 1)`.
- Only `translate`, `scale` and `opacity` animate (compositor properties).

## Rules

- Untagged `go(to)` slides; a caller that switches tabs passes `fade` (`DEFAULT_TAB`). `none` is
  instant. The defaults are `DEFAULT_LINK` and `DEFAULT_TAB` in `spec.ts`.
- Reduced motion: `prefers-reduced-motion: reduce` makes the navigator skip the transition and
  the CSS zero every duration, so the swap is instant (movement is dropped, nothing else added).
- The update callback waits (frame polling, 1 s cap) until the `screen` element changed, so the
  new route is what gets captured. No `document.startViewTransition` (Firefox before 144, older
  Safari) means a plain, instant navigate. Pass `start: undefined` to force that.
- `onEvent({ t, dir, ran })` fires once per navigation; `ran` is true when the transition's
  `ready` resolved, false when it was skipped, unsupported, reduced or `none`.

## Limits

- Swipe gestures are not generated; a swipe would call `go` with its transition.
- A hardware or browser back button bypasses `go`, so it swaps instantly and the stack is not popped.
- Navigating to a screen already in history pushes another entry (a router that pops instead
  leaves the stack one deeper than the history).
- Keyframes are predetermined, not gesture-driven; a second `go` mid-transition skips the first.
