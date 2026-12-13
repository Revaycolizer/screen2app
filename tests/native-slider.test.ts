// The Android slider: the value is set by touch (a native view has no range input); the web file is untouched.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { copyNative } from "../packages/screen2app/src/targets/one/runtime.ts";
import { sliderTouch, sliderValue } from "../packages/screen2app/src/targets/one/runtime/native/lib/sliderValue.ts";

const KEY = "ui/Slider.tsx";
const web = readFileSync(new URL(`../packages/screen2app/src/targets/one/runtime/${KEY}`, import.meta.url), "utf8");
const override = () => copyNative().get(KEY)!;

test("a touch position maps to 0..100 of the width, as a whole number", () => {
  assert.equal(sliderValue(0, 200), 0);
  assert.equal(sliderValue(100, 200), 50);
  assert.equal(sliderValue(200, 200), 100);
  assert.equal(sliderValue(33.4, 100), 33);
  assert.equal(sliderValue(33.5, 100), 34);
});

test("positions outside the track clamp, and an unmeasured track gives 0", () => {
  assert.equal(sliderValue(-30, 200), 0);
  assert.equal(sliderValue(260, 200), 100);
  assert.equal(sliderValue(10, 0), 0);
  assert.equal(sliderValue(Number.NaN, 200), 0);
  assert.equal(sliderValue(10, Number.NaN), 0);
});

test("the override reads the touch from DOM events and the element box, not RN layout props", () => {
  const text = override();
  assert.ok(text.includes("sliderValue(") || text.includes("sliderTouch("), "uses the slider helpers");
  assert.match(text, /onTouchStart:/);
  assert.match(text, /onTouchMove:/);
  assert.doesNotMatch(text, /onLayout/);
  assert.doesNotMatch(text, /locationX/);
  assert.doesNotMatch(text, /nativeEvent/);
  assert.doesNotMatch(text, /useRef/);
});

test("the touch handler measures the element box and reads the first touch", () => {
  const lib = readFileSync(new URL("../packages/screen2app/src/targets/one/runtime/native/lib/sliderValue.ts", import.meta.url), "utf8");
  assert.match(lib, /getBoundingClientRect/);
  assert.match(lib, /touches/);
  assert.doesNotMatch(lib, /\bany\b/);
});

test("the handler maps a touch inside the element box to a value", () => {
  let got = -1;
  const touch = sliderTouch((n) => { got = n; });
  touch({ currentTarget: { getBoundingClientRect: () => ({ left: 16, width: 416 }) }, touches: [{ clientX: 100 }] });
  assert.equal(got, 20);
  touch({ currentTarget: { getBoundingClientRect: () => ({ left: 16, width: 416 }) }, clientX: 432 });
  assert.equal(got, 100);
  touch({ currentTarget: { getBoundingClientRect: () => ({ left: 16, width: 416 }) }, touches: [] , clientX: 0 });
  assert.equal(got, 0);
});

test("the override keeps the slider semantics", () => {
  const text = override();
  for (const a of ['role: "slider"', "aria-valuenow", "aria-valuemin", "aria-valuemax", "aria-label"]) assert.ok(text.includes(a), a);
});

test("every difference from the web file sits behind the platform switch, within a bound", () => {
  const a = web.split("\n"), b = override().split("\n").slice(1);
  const added = b.filter((l) => !a.includes(l)), dropped = a.filter((l) => !b.includes(l));
  assert.ok(added.length >= 1 && added.length <= 14, `${added.length} lines added`);
  assert.ok(dropped.length <= 4, `${dropped.length} lines dropped`);
  assert.match(override(), /const web = process\.env\.ONE_PLATFORM === "web";/);
  assert.ok(override().includes("{...(web ? {} : {"), "touch props and semantics are spread only off the web platform");
});

test("the range input stays on web only", () => {
  const line = override().split("\n").filter((l) => l.includes('type="range"') || l.includes("{web &&"));
  assert.ok(line.length >= 1, "input is guarded by the platform constant");
  assert.ok(web.includes('type="range"'), "the web file keeps its input");
});
