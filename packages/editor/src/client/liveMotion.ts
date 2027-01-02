// How the two screens of a transition move, from the same table the exported app's CSS is written from (packages/motion).
import { SLIDE_SPEC, TIMING } from "../../../motion/spec.ts";

/** where one screen starts and ends, as fractions of its own size (x, y), its opacity and its scale */
export type Pose = { x: number; y: number; o: number; s: number };
export type Frames = { from: Pose; to: Pose; front: boolean };
export type Plan = { ms: number; ease: string; enter: Frames; exit: Frames };

const REST: Pose = { x: 0, y: 0, o: 1, s: 1 };
export const EASE = `cubic-bezier(${TIMING.ease.join(", ")})`;

/** the plan for a kind going forward or back, or null for no animation; back plays the forward motion reversed */
export function plan(kind: string, dir: "forward" | "back"): Plan | null {
  const sl = SLIDE_SPEC[kind as keyof typeof SLIDE_SPEC];
  let enter: Pose, exit: Pose, ms: number;
  if (sl) {
    const at = (v: number): Pose => ({ ...REST, x: sl.axis === "x" ? v : 0, y: sl.axis === "y" ? v : 0 });
    enter = at(sl.enter);
    exit = { ...at(sl.exit), o: TIMING.parked };
    ms = TIMING.slideMs;
  } else if (kind === "fade") {
    enter = { ...REST, o: 0 };
    exit = REST; // the old screen stays where it is, under the one that fades in (and back, the revealed one is already there)
    ms = TIMING.fadeMs;
  } else if (kind === "expand") {
    enter = { ...REST, o: 0, s: TIMING.scaleIn };
    exit = { ...REST, o: 0, s: TIMING.scaleOut };
    ms = TIMING.expandMs;
  } else return null;
  const fwd = dir === "forward";
  // forward: the new screen comes in over the old one; back: the screen being left goes out over the one beneath it
  return {
    ms,
    ease: EASE,
    enter: fwd ? { from: enter, to: REST, front: true } : { from: exit, to: REST, front: false },
    exit: fwd ? { from: REST, to: exit, front: false } : { from: REST, to: enter, front: true },
  };
}

const pct = (v: number) => `${v * 100}%`;
/** the CSS custom properties that `.pv-move` (styles/live.css) animates between */
export const cssVars = (f: Frames, plan: Plan): Record<string, string | number> => ({
  "--fx": pct(f.from.x), "--fy": pct(f.from.y), "--fo": f.from.o, "--fs": f.from.s,
  "--tx": pct(f.to.x), "--ty": pct(f.to.y), "--to": f.to.o, "--ts": f.to.s,
  "--ms": `${plan.ms}ms`, "--ease": plan.ease, zIndex: f.front ? 2 : 1,
});
