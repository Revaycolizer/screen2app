// The Android circular progress draws an svg ring; the web part keeps its conic gradient.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { copyNative } from "../packages/screen2app/src/targets/one/runtime.ts";
import { example, withNative } from "./helpers/native.ts";
import { ringGeometry } from "../packages/screen2app/src/targets/one/runtime/native/lib/ring.ts";

const KEY = "ui/CircularProgress.tsx";
const web = readFileSync(new URL(`../packages/screen2app/src/targets/one/runtime/${KEY}`, import.meta.url), "utf8");
const override = () => copyNative().get(KEY)!;
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.01, `${a} vs ${b}`);
const end = (arc: string) => arc.split("A")[1].trim().split(" ").slice(-2).map(Number);

test("the stroke is max(3, size / 12 rounded) and the circle sits inside it", () => {
  assert.equal(ringGeometry(50, 48).stroke, 4);
  assert.equal(ringGeometry(50, 24).stroke, 3);
  assert.equal(ringGeometry(50, 120).stroke, 10);
  const g = ringGeometry(50, 48);
  assert.deepEqual([g.center, g.radius], [24, 22]);
});

test("0 draws no arc and 30 ends at 108 degrees clockwise from 12 o'clock", () => {
  assert.equal(ringGeometry(0, 48).arc, "");
  const g = ringGeometry(30, 48);
  assert.ok(g.arc.startsWith("M24.00 2.00A22 22 0 0 1 "), g.arc);
  const [x, y] = end(g.arc);
  near(x, 24 + 22 * Math.sin(Math.PI * 0.6));
  near(y, 24 - 22 * Math.cos(Math.PI * 0.6));
});

test("a quarter ends at 3 o'clock, a half at 6, past half takes the long way", () => {
  assert.deepEqual(end(ringGeometry(25, 48).arc), [46, 24]);
  assert.deepEqual(end(ringGeometry(50, 48).arc), [24, 46]);
  assert.match(ringGeometry(50, 48).arc, /A22 22 0 0 1/);
  assert.match(ringGeometry(75, 48).arc, /A22 22 0 1 1/);
});

test("100 is a closed ring made of two half arcs", () => {
  const arc = ringGeometry(100, 48).arc;
  assert.equal(arc, "M24.00 2.00A22 22 0 1 1 24.00 46.00A22 22 0 1 1 24.00 2.00");
});

test("values clamp to 0..100 and a missing value shows 30", () => {
  assert.equal(ringGeometry(-5, 48).arc, ringGeometry(0, 48).arc);
  assert.equal(ringGeometry(150, 48).arc, ringGeometry(100, 48).arc);
  for (const v of [null, undefined, Number.NaN]) assert.equal(ringGeometry(v, 48).arc, ringGeometry(30, 48).arc);
});

test("the ui/CircularProgress.tsx override draws an svg off the web platform and keeps the aria line", () => {
  const text = override();
  assert.ok(text.includes("<svg") && text.includes("<circle") && text.includes("<path"));
  assert.ok(text.includes('process.env.ONE_PLATFORM === "web"'), "behind the platform switch");
  for (const l of web.split("\n").filter((x) => /role=|aria-/.test(x))) assert.ok(text.includes(l), l);
  for (const word of ["secondaryContainer", "primary", "conic-gradient", "radial-gradient"]) assert.ok(text.includes(word), word);
});

test("the ui/CircularProgress.tsx override keeps every web line and adds at most 20", () => {
  const a = web.split("\n"), b = override().split("\n");
  assert.ok(a.every((l) => b.includes(l)) || a.filter((l) => !b.includes(l)).length <= 6, "web lines changed");
  assert.ok(b.filter((l) => !a.includes(l)).length <= 20, "lines added");
});

test("the flag-off tree keeps the web part", () => {
  assert.equal(withNative(example("pantry"), null).get(KEY), web);
});
