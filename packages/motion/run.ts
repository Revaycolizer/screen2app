// createNavigator(): wraps navigate/back in a view transition. It keeps the entry stack so that
// back replays the popped entry's transition in reverse, waits for the new
// screen to be in the DOM before the transition captures it, and falls back to an instant swap
// for "none", reduced motion, a missing API or a skipped transition.
import { DEFAULT_LINK } from "./spec.ts";
import type { Direction, Navigator, NavigatorOptions, StartFn } from "./types.ts";

const doc = (): any => (globalThis as any).document;

const defaultStart: StartFn = (update, types) => {
  const d = doc();
  if (!d?.startViewTransition) return null;
  try {
    return d.startViewTransition({ update, types });
  } catch {
    return d.startViewTransition(update);
  }
};

const defaultHere = () => (globalThis as any).location?.pathname as string | undefined;

const defaultListen = (fn: () => void) => (globalThis as any).addEventListener?.("popstate", fn);

const defaultReduced = () => !!(globalThis as any).matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// Inside a view-transition update callback rAF is suppressed, so a frame wait is a timer floor. Wait for the
// next DOM mutation instead (the router's commit); the 50 ms timer only bounds a swap that mutates nothing.
const defaultFrame = () =>
  new Promise<void>((resolve) => {
    const MO = (globalThis as any).MutationObserver;
    const root = doc()?.documentElement;
    let mo: any;
    const end = () => (clearTimeout(timer), mo?.disconnect(), resolve());
    const timer = setTimeout(end, 50);
    if (MO && root) (mo = new MO(() => queueMicrotask(end))).observe(root, { childList: true, subtree: true });
  });

export function createNavigator(o: NavigatorOptions): Navigator {
  const stack: string[] = [];
  const start = "start" in o ? o.start : defaultStart;
  const reduced = o.reduced ?? defaultReduced;
  const frame = o.frame ?? defaultFrame;
  const current = o.current ?? (() => doc()?.querySelector(o.screen ?? "main"));
  const cap = o.capMs ?? 1000;
  const here = o.here ?? defaultHere;
  let pending = false; // a transition is running: further go() calls are dropped
  let ownBack = false; // our own back() will fire one popstate that must not pop again
  let ownTimer: ReturnType<typeof setTimeout> | undefined;
  (o.listen ?? defaultListen)(() => {
    // browser back/swipe: the route already changed, so the reverse transition cannot capture it; swap instantly
    if (ownBack) { ownBack = false; clearTimeout(ownTimer); } else stack.pop();
  });

  async function arrived(before: unknown) {
    const t0 = Date.now();
    while (current() === before && Date.now() - t0 < cap) await frame();
  }

  function play(t: string, dir: Direction, act: () => void) {
    const emit = (ran: boolean) => o.onEvent?.({ t, dir, ran });
    const types = dir === "back" ? [t, "back"] : [t];
    const done = () => { pending = false; };
    const vt = t === "none" || !start || reduced() ? null : start(async () => { const before = current(); act(); await arrived(before); }, types);
    if (!vt) {
      act();
      emit(false);
      return done();
    }
    vt.ready.then(() => emit(true), () => emit(false));
    vt.finished.catch(() => {}).then(done);
  }

  return {
    depth: () => stack.length,
    go(to, t) {
      if (pending) return;
      if (to === "back") {
        pending = true;
        ownBack = true;
        clearTimeout(ownTimer);
        ownTimer = setTimeout(() => (ownBack = false), cap); // no popstate came (nothing to go back to)
        return play(stack.pop() ?? t ?? DEFAULT_LINK, "back", o.back);
      }
      if (to === here()) return; // same route: nothing changes, so nothing is pushed or animated
      const kind = t ?? DEFAULT_LINK;
      pending = true;
      stack.push(kind);
      play(kind, "forward", () => o.navigate(to));
    },
  };
}
