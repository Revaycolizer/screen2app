// Preview: one screen at the window size picked, as large as the room allows.
import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "../packages/editor/src/client/build.ts";
import { choices, current, designChoices, previewZoom, spotOf } from "../packages/editor/src/client/preview.ts";
import { withBoxIds } from "../packages/editor/src/ops/flow.ts";
import { addLarge } from "../packages/editor/src/ops/layouts.ts";
import type { Design } from "../packages/editor/src/ops/types.ts";
import { pantry, withFlow } from "./helpers/flow.ts";

const flowed = () => withBoxIds(withFlow() as unknown as Design);
const screen = (d: Design, id: string) => build(d, null).model!.screens.find((s) => s.id === id)!;

test("a screen of containers is previewed at three sizes, and the choice showing is the size", () => {
  const d = flowed(), s = screen(d, "home");
  assert.deepEqual(choices(s).map((c) => c.id), ["phone", "tablet", "desktop"]);
  assert.match(choices(s)[1].hint, /from 600 px/);
  assert.match(choices(s)[0].hint, /below 600 px/);
  for (const z of ["phone", "tablet", "desktop"] as const) assert.equal(current(s, z, "phone"), z);
});

test("a screen with a Large layout has two choices, and any other screen has just the phone", () => {
  const d = addLarge(pantry() as unknown as Design, "home").design;
  const s = screen(d, "home");
  assert.deepEqual(choices(s).map((c) => c.id), ["phone", "large"]);
  assert.equal(current(s, "phone", "large"), "large");
  assert.equal(current(s, "desktop", "phone"), "phone");
  const plain = screen(pantry() as unknown as Design, "detail");
  assert.deepEqual(choices(plain).map((c) => c.id), ["phone"]);
  assert.equal(current(plain, "desktop", "large"), "phone");
  assert.deepEqual(choices(undefined).map((c) => c.id), ["phone"]);
});

test("the width a view is drawn at: the size's own for containers, the layout's for the others", () => {
  const d = flowed(), m = build(d, null).model!;
  assert.deepEqual(["phone", "tablet", "desktop"].map((z) => spotOf(m, d, screen(d, "home"), z as never, "phone").w), [412, 812, 1280]);
  const big = addLarge(pantry() as unknown as Design, "home").design, mb = build(big, null).model!;
  const s = screen(big, "home");
  assert.equal(spotOf(mb, big, s, "phone", "large").w, s.large!.w);
  assert.equal(spotOf(mb, big, s, "phone", "phone").w, 412);
});

test("zoom: true size when it fits, otherwise the largest that fits; never above 100% or below 10%", () => {
  assert.equal(previewZoom({ w: 1800, h: 900 }, { w: 1280, h: 800 }), 1);
  const z = previewZoom({ w: 1000, h: 700 }, { w: 1280, h: 800 });
  assert.ok(z < 1 && 1280 * z <= 1000 && 800 * z <= 700, String(z));
  assert.ok(Math.abs(previewZoom({ w: 1800, h: 500 }, { w: 412, h: 892 }) - (500 - 32) / 892) < 1e-9, "a phone is limited by its height");
  assert.equal(previewZoom({ w: 50, h: 50 }, { w: 5000, h: 5000 }), 0.1);
  assert.equal(previewZoom({ w: 0, h: 0 }, { w: 100, h: 100 }), 0.5, "before the room is measured");
});

test("the size switch of the top bar: every screen shows Phone; a phone-only screen locks Tablet and Desktop until it is made responsive", () => {
  const plain = designChoices(screen(pantry() as unknown as Design, "home"));
  assert.deepEqual(plain.map((c) => [c.id, !!c.locked]), [["phone", false], ["tablet", true], ["desktop", true]]);
  assert.match(plain[1].hint, /Make this screen responsive/);
  const fl = designChoices(screen(flowed(), "home"));
  assert.deepEqual(fl.map((c) => [c.id, !!c.locked]), [["phone", false], ["tablet", false], ["desktop", false]]);
  const big = designChoices(screen(addLarge(pantry() as unknown as Design, "home").design, "home"));
  assert.deepEqual(big.map((c) => c.id), ["phone", "large"], "a screen with a Large layout keeps its two layouts");
  assert.deepEqual(designChoices(undefined).map((c) => c.id), ["phone", "tablet", "desktop"]);
});
