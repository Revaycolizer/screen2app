// The back stack follows real route changes. Fake start(), fake route, fake popstate.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createNavigator } from "../packages/motion/index.ts";

function rig(opts: { frameMs?: number } = {}) {
  let route = "/";
  let screen = {};
  const history = ["/"];
  const pop: (() => void)[] = [];
  const started: string[][] = [];
  const nav = createNavigator({
    navigate: (to) => { if (to !== route) { route = to; history.push(to); screen = {}; } },
    back: () => { history.pop(); route = history[history.length - 1]; screen = {}; },
    reduced: () => false,
    here: () => route,
    listen: (fn) => pop.push(fn),
    current: () => screen,
    frame: () => new Promise((r) => setTimeout(r, opts.frameMs ?? 0)),
    capMs: 300,
    start: (update, types) => { started.push(types); const p = Promise.resolve(update()); return { ready: p, finished: p }; },
  });
  return { nav, history, started, pop, settle: () => new Promise((r) => setTimeout(r, 20)) };
}

test("double tap on a link: one stack entry, one transition, no capMs wait", async () => {
  const r = rig();
  const t0 = Date.now();
  r.nav.go("/a"); r.nav.go("/a");
  await r.settle();
  r.nav.go("/a"); // after the first settled: same route, still dropped
  await r.settle();
  assert.equal(r.nav.depth(), 1);
  assert.equal(r.started.length, 1);
  assert.ok(Date.now() - t0 < 250, "no 300 ms cap wait");
});

test("two go(/a) then back: stack is empty and history is back at /", async () => {
  const r = rig();
  r.nav.go("/a"); r.nav.go("/a");
  await r.settle();
  r.nav.go("back");
  await r.settle();
  assert.equal(r.nav.depth(), 0);
  assert.deepEqual(r.history, ["/"]);
  assert.deepEqual(r.started[1], ["slide", "back"]);
});

test("browser back pops the stack and starts no transition; our own back pops once", async () => {
  const r = rig();
  r.nav.go("/a", "fade"); await r.settle();
  r.nav.go("/b", "expand"); await r.settle();
  r.pop[0](); // browser back
  assert.equal(r.nav.depth(), 1);
  assert.equal(r.started.length, 2, "instant: no new transition");
  r.nav.go("back"); await r.settle();
  r.pop[0](); // the popstate our own back() causes
  assert.equal(r.nav.depth(), 0, "popped once, not twice");
  assert.deepEqual(r.started[2], ["fade", "back"]);
});

test("a go() while a transition is pending is dropped", async () => {
  const r = rig({ frameMs: 5 });
  r.nav.go("/a"); r.nav.go("/b");
  await r.settle(); await r.settle();
  assert.deepEqual(r.history, ["/", "/a"]);
  assert.equal(r.nav.depth(), 1);
});
