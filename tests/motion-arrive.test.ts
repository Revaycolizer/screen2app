// P2 view transitions (r2 performance review): the update callback must not wait on a timer floor.
// Fake DOM: rAF never fires (as inside a view-transition update); a MutationObserver reports commits.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createNavigator } from "../packages/motion/index.ts";

const g = globalThis as any;
const observers = new Set<() => void>();
const commit = () => [...observers].forEach((cb) => cb());

function withFakeDom<T>(fn: () => Promise<T>): Promise<T> {
  const saved = ["document", "MutationObserver", "requestAnimationFrame"].map((k) => [k, g[k]] as const);
  g.document = { documentElement: {} };
  g.requestAnimationFrame = () => 0; // suppressed: never calls back
  g.MutationObserver = class { cb: () => void; constructor(cb: () => void) { this.cb = cb; }
    observe() { observers.add(this.cb); } disconnect() { observers.delete(this.cb); } };
  return fn().finally(() => saved.forEach(([k, v]) => (g[k] = v)));
}

function rig(commitAfterMs: number | null, capMs = 1000) {
  let screen = {};
  const t: { u0?: number; u1?: number } = {};
  const nav = createNavigator({
    navigate: () => { if (commitAfterMs !== null) setTimeout(() => { screen = {}; commit(); }, commitAfterMs); },
    back: () => {}, current: () => screen, reduced: () => false, capMs, here: () => "/",
    start: (update) => { t.u0 = performance.now(); const p = Promise.resolve(update()).then(() => (t.u1 = performance.now()));
      return { ready: p, finished: p }; },
  });
  return { nav, t };
}

test("the update callback resolves right after the DOM commit, not after a 50 ms timer", () =>
  withFakeDom(async () => {
    // wall-clock timing: the best of three runs must beat the old 50 ms timer, so a busy machine cannot fail it
    const tooks: number[] = [];
    for (let i = 0; i < 3; i++) {
      const { nav, t } = rig(10);
      nav.go("/x", "slide");
      await new Promise((r) => setTimeout(r, 120));
      tooks.push(t.u1! - t.u0!);
      assert.equal(observers.size, 0, "observer disconnected");
    }
    const took = Math.min(...tooks);
    assert.ok(took >= 9 && took < 35, `update took ${tooks.map((x) => x.toFixed(1)).join(", ")} ms (a 50 ms timer would give >= 50)`);
  }));

test("with no commit the wait is still bounded by capMs", () =>
  withFakeDom(async () => {
    const { nav, t } = rig(null, 120);
    nav.go("/x", "slide");
    await new Promise((r) => setTimeout(r, 300));
    const took = t.u1! - t.u0!;
    assert.ok(took >= 115 && took < 250, `bounded wait ${took.toFixed(1)} ms`);
    assert.equal(observers.size, 0, "no observer left behind");
  }));
