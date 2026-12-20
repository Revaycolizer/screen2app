// packages/motion navigator with a fake view-transition API, fake reduced-motion and fake DOM.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createNavigator } from "../packages/motion/index.ts";

function rig(over: { reduced?: boolean; noVt?: boolean; skip?: boolean } = {}) {
  const log: string[] = [];
  const started: { types: string[] }[] = [];
  let screen = { n: 0 };
  const nav = createNavigator({
    navigate: (to) => { log.push(`navigate ${to}`); screen = { n: screen.n + 1 }; },
    back: () => { log.push("back"); screen = { n: screen.n + 1 }; },
    reduced: () => !!over.reduced,
    current: () => screen,
    frame: () => Promise.resolve(),
    start: over.noVt ? undefined : (update, types) => {
      started.push({ types });
      const done = Promise.resolve(update());
      return { ready: over.skip ? done.then(() => Promise.reject(new Error("skipped"))) : done, finished: done };
    },
    onEvent: (e) => log.push(`event ${e.t} ${e.dir} ${e.ran}`),
  });
  const settle = () => new Promise((r) => setTimeout(r, 5));
  return { nav, log, started, settle };
}

test("slide runs a view transition with its type and reports ran", async () => {
  const r = rig();
  r.nav.go("/a", "slide");
  await r.settle();
  assert.deepEqual(r.started, [{ types: ["slide"] }]);
  assert.deepEqual(r.log, ["navigate /a", "event slide forward true"]);
});

test("none does not start a view transition; the route still changes", async () => {
  const r = rig();
  r.nav.go("/a", "none");
  await r.settle();
  assert.equal(r.started.length, 0);
  assert.deepEqual(r.log, ["navigate /a", "event none forward false"]);
});

test("reduced motion, a missing API and a skipped transition all end instantly with ran=false", async () => {
  for (const o of [{ reduced: true }, { noVt: true }, { skip: true }]) {
    const r = rig(o);
    r.nav.go("/a", "fade");
    await r.settle();
    assert.equal(r.log[0], "navigate /a");
    assert.equal(r.log[r.log.length - 1], "event fade forward false", JSON.stringify(o));
    assert.equal(r.started.length, "skip" in o ? 1 : 0, JSON.stringify(o));
  }
});

test("back replays the popped transition, reversed; an untagged link slides", async () => {
  const r = rig();
  r.nav.go("/a", "expand");
  await r.settle();
  r.nav.go("/b");
  await r.settle();
  r.nav.go("back");
  await r.settle();
  r.nav.go("back", "fade");
  await r.settle();
  assert.deepEqual(r.started.map((s) => s.types), [["expand"], ["slide"], ["slide", "back"], ["expand", "back"]]);
  assert.deepEqual(r.log.filter((l) => l.startsWith("event")).slice(2), ["event slide back true", "event expand back true"]);
  assert.equal(r.log.filter((l) => l === "back").length, 2);
  r.nav.go("back", "slideUp");
  await r.settle();
  assert.deepEqual(r.started[4].types, ["slideUp", "back"], "empty history: the link's own transition");
});

test("the update callback waits for the new screen before the capture", async () => {
  const r = rig();
  let waited = 0;
  const nav = createNavigator({
    navigate: () => {}, back: () => {}, current: () => screen, reduced: () => false,
    // the screen changes on the third frame poll, so the test depends on no timer length
    frame: () => new Promise((res) => (++waited === 3 && (screen = {}), setTimeout(res, 1))),
    start: (update) => { const p = Promise.resolve(update()); order.push("start"); return { ready: p.then(() => order.push("ready")), finished: p }; },
  });
  let screen = {};
  const first = screen;
  const order: string[] = [];
  nav.go("/x", "slide");
  const deadline = Date.now() + 5000;
  while (!order.includes("ready") && Date.now() < deadline) await new Promise((res) => setTimeout(res, 2));
  assert.equal(waited, 3, `polled ${waited} frames`);
  assert.deepEqual(order, ["start", "ready"]);
  assert.notEqual(screen, first, "the callback returned only after the screen changed");
});
