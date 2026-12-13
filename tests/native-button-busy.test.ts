// The Android submit button: dimmed and inert while a send is running, announced as disabled, web look unchanged.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { copyNative } from "../packages/screen2app/src/targets/one/runtime.ts";
import { submitLook } from "../packages/screen2app/src/targets/one/runtime/native/lib/buttonState.ts";

const KEY = "ui/Button.tsx";
const web = readFileSync(new URL(`../packages/screen2app/src/targets/one/runtime/${KEY}`, import.meta.url), "utf8");
const override = () => copyNative().get(KEY)!;

test("a busy submit button is dimmed and ignores touches", () => {
  assert.deepEqual(submitLook(true), { opacity: 0.6, pointerEvents: "none" });
});

test("an idle submit button looks normal and takes touches", () => {
  assert.deepEqual(submitLook(false), { opacity: 1, pointerEvents: "auto" });
});

test("the override uses the look and the disabled state, only off the web platform", () => {
  const text = override();
  assert.ok(text.includes("submitLook("), "uses submitLook");
  assert.ok(text.includes("aria-disabled"), "sets aria-disabled");
  for (const l of text.split("\n").filter((x) => x.includes("submitLook(") || x.includes("aria-disabled"))) {
    assert.ok(l.includes('process.env.ONE_PLATFORM !== "web"'), `not behind the platform switch: ${l}`);
  }
});

test("the override differs from the web button by at most 8 lines and keeps the glyph colour", () => {
  const a = web.split("\n"), b = override().split("\n").slice(1);
  assert.equal(b.length, a.length);
  assert.ok(a.filter((line, i) => line !== b[i]).length <= 8);
  assert.match(override(), /<Icon [^>]*color=\{variantStyle\(look\.variant\)\.color\}/);
});
