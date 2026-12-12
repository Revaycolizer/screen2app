// The motion table as data (a parity test under tests/ pins the numbers).
import type { Kind } from "./types.ts";

export const KINDS: readonly Kind[] = ["slide", "slideLeft", "slideUp", "slideDown", "fade", "expand", "none"];

/** axis, where the new screen enters from and where the old one parks (fractions of the screen) */
export const SLIDE_SPEC: Partial<Record<Kind, { axis: "x" | "y"; enter: number; exit: number }>> = {
  slide: { axis: "x", enter: 1, exit: -0.3 },
  slideLeft: { axis: "x", enter: -1, exit: 0.3 },
  slideUp: { axis: "y", enter: 1, exit: -0.3 },
  slideDown: { axis: "y", enter: -1, exit: 0.3 },
};

export const TIMING = {
  /** EASE = [0.2, 0, 0, 1] */
  ease: [0.2, 0, 0, 1] as const,
  slideMs: 420,
  fadeMs: 300,
  expandMs: 360,
  /** opacity of the screen parked behind a slide */
  parked: 0.6,
  scaleIn: 0.92,
  scaleOut: 1.06,
};

/** SPRING, used when the design's motion is "expressive" */
export const SPRING = { stiffness: 360, damping: 26, mass: 1 };

/** a tab switch with no transition of its own fades; any other link with none slides */
export const DEFAULT_LINK: Kind = "slide";
export const DEFAULT_TAB: Kind = "fade";
