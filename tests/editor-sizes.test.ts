// What size a screen of containers is drawn at, and where each screen sits on the canvas.
import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "../packages/editor/src/client/build.ts";
import { viewPlan, widthOf } from "../packages/editor/src/client/sizes.ts";
import { extent } from "../packages/editor/src/client/zoom.ts";
import { withBoxIds } from "../packages/editor/src/ops/flow.ts";
import type { Design } from "../packages/editor/src/ops/types.ts";
import { pantry, withFlow } from "./helpers/flow.ts";

const d = () => withBoxIds(withFlow() as unknown as Design);
const model = (x: Design) => build(x, null).model!;

test("a size is drawn at a width the app would use it at", () => {
  for (const bp of [{ tablet: 600, desktop: 1024 }, { tablet: 480, desktop: 700 }, { tablet: 320, desktop: 321 }, { tablet: 900, desktop: 1600 }]) {
    const [p, t, w] = [widthOf("phone", bp), widthOf("tablet", bp), widthOf("desktop", bp)];
    assert.ok(p < bp.tablet, `phone ${p} is below ${bp.tablet}`);
    assert.ok(t >= bp.tablet && t < bp.desktop || bp.desktop - bp.tablet < 2, `tablet ${t} is in [${bp.tablet}, ${bp.desktop})`);
    assert.ok(w >= bp.desktop, `desktop ${w} is from ${bp.desktop}`);
  }
  assert.deepEqual(["phone", "tablet", "desktop"].map((z) => widthOf(z as never, { tablet: 600, desktop: 1024 })), [412, 812, 1280]);
});

test("at phone size every screen is where the file says; a wider screen pushes the ones after it right", () => {
  const m = model(d());
  const phone = viewPlan(m, d(), "phone");
  assert.deepEqual([...phone.values()].map((p) => [p.x, p.w]), [[0, 412], [492, 412], [984, 412], [1476, 412]]);
  const desk = viewPlan(m, d(), "desktop");
  assert.deepEqual([desk.get("home")!.x, desk.get("home")!.w], [0, 1280]);
  const xs = [...desk.values()].map((p) => [p.x, p.x + p.w]);
  for (let i = 1; i < xs.length; i++) assert.equal(xs[i][0], xs[i - 1][1] + 80, "80 apart, no overlap");
  assert.deepEqual([...desk.values()].slice(1).map((p) => p.w), [412, 412, 412], "screens without containers stay phones");
});

test("a design without containers is drawn exactly as before at every size", () => {
  const m = model(pantry() as unknown as Design);
  const same = (z: "tablet" | "desktop") => assert.deepEqual([...viewPlan(m, pantry() as unknown as Design, z)], [...viewPlan(m, pantry() as unknown as Design, "phone")]);
  same("tablet"); same("desktop");
});

test("the canvas is as big as the size being drawn needs, and the old call still works", () => {
  const m = model(d());
  assert.ok(extent(m, d(), "desktop").w > extent(m, d(), "phone").w);
  assert.deepEqual(extent(m, d()), extent(m, d(), "phone"));
  assert.ok(extent(m, d(), "phone").w >= 1476 + 412);
});
