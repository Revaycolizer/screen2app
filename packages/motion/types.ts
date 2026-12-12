// Shared types of the motion package. Nothing here names a product, design or framework.
export type Kind = "slide" | "slideLeft" | "slideUp" | "slideDown" | "fade" | "expand" | "none";
export type Direction = "forward" | "back";
export type Motion = "standard" | "expressive";

/** what happened to one navigation: `ran` is true when a view transition really started */
export type MotionEvent = { t: string; dir: Direction; ran: boolean };

/** the part of a ViewTransition the navigator uses */
export type TransitionLike = { ready: Promise<unknown>; finished: Promise<unknown> };
export type StartFn = (update: () => Promise<void> | void, types: string[]) => TransitionLike | null | undefined;

export type NavigatorOptions = {
  /** open a route (called inside the transition's update callback) */
  navigate: (to: string) => void;
  /** go back one entry (same rules) */
  back: () => void;
  /** true when motion must be skipped; default reads prefers-reduced-motion */
  reduced?: () => boolean;
  /** starts a view transition; default wraps document.startViewTransition (types when supported) */
  start?: StartFn;
  /** CSS selector of the animated screen element; default "main" */
  screen?: string;
  /** a value that changes when the new screen is in the DOM; default: the `screen` element */
  current?: () => unknown;
  /** wait for the next change; default the next DOM mutation, bounded by a 50 ms timer (rAF is suppressed in the update) */
  frame?: () => Promise<void>;
  /** longest wait for the new screen, ms (default 1000) */
  capMs?: number;
  /** the current route; a go() to it is dropped. Default location.pathname */
  here?: () => string | undefined;
  /** subscribe to browser back/forward (popstate); default window popstate */
  listen?: (fn: () => void) => void;
  onEvent?: (e: MotionEvent) => void;
};

export type Navigator = { go: (to: string, t?: string) => void; depth: () => number };
