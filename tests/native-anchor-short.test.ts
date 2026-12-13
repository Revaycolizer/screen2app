// A window too short for the design already pays the bottom inset through the screen padding,
// so anchored parts must not be lifted by it a second time.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fillsWindow, placeStyle, screenStyle } from "../packages/screen2app/src/targets/one/runtime/native/lib/screenStyle.ts";

const design = { length: 892, height: 892 };
const bottoms = (windowH: number, insetTop: number, insetBottom: number) => {
  const fits = fillsWindow({ ...design, windowH, insetTop });
  return [0, 104, 136].map((d) => (placeStyle(false, 0, d, insetBottom, fits) as { bottom: number }).bottom);
};

test("short window: the anchored distance stays the design distance", () => {
  assert.deepEqual(bottoms(640, 24, 48), [0, 104, 136]);
});
test("tall phone: the extra inset still lifts by 24 for a 48 inset", () => {
  assert.deepEqual(bottoms(997.33, 53, 48), [24, 128, 160]);
});
test("tall phone with a gesture bar: no lift", () => {
  assert.deepEqual(bottoms(997.33, 53, 24), [0, 104, 136]);
});
test("boundary: room exactly equal to the length counts as fitting", () => {
  assert.equal(fillsWindow({ ...design, windowH: 916, insetTop: 24 }), true);
  assert.equal(fillsWindow({ ...design, windowH: 915.99, insetTop: 24 }), false);
  assert.deepEqual(bottoms(916, 24, 48), [24, 128, 160]);
});
test("screenStyle and the predicate agree on the bottom padding", () => {
  for (const [windowH, insetTop] of [[640, 24], [916, 24], [997.33, 53]]) {
    const fits = fillsWindow({ ...design, windowH, insetTop });
    const pad = screenStyle(false, 892, 892, "x", { windowH, insetTop }).paddingBottom;
    assert.equal(pad, fits ? 0 : "env(safe-area-inset-bottom)");
  }
});
test("a scrolling design and no window never fit", () => {
  assert.equal(fillsWindow({ length: 1100, height: 892, windowH: 2000, insetTop: 0 }), false);
  assert.equal(fillsWindow({ ...design, windowH: 0, insetTop: 0 }), false);
});
test("the web branch keeps its exact style object", () => {
  assert.deepEqual(placeStyle(true, 40, 104, 48, false), { top: 40 });
  assert.deepEqual(placeStyle(false, 40, undefined, 48, false), { top: 40 });
});
