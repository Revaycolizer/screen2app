// The Android select draws a dropdown arrow beside the native control; the web select is unchanged.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { copyNative } from "../packages/screen2app/src/targets/one/runtime.ts";
import { knownIcon } from "../packages/screen2app/src/targets/one/native/icons.ts";

const KEY = "ui/Select.tsx";
const web = readFileSync(new URL(`../packages/screen2app/src/targets/one/runtime/${KEY}`, import.meta.url), "utf8");
const override = () => copyNative().get(KEY)!;

test("the ui/Select.tsx override draws the arrow only off the web platform, hidden from assistive tech", () => {
  const line = override().split("\n").find((l) => l.includes("arrow_drop_down"));
  assert.ok(line, "arrow_drop_down is drawn");
  assert.ok(line.includes('process.env.ONE_PLATFORM !== "web"'), "behind the platform switch");
  assert.ok(line.includes("aria-hidden"), "not a second control");
  assert.ok(line.includes("pointerEvents"), "touches reach the select");
});

test("the ui/Select.tsx override differs from the web select by at most 6 lines", () => {
  const a = web.split("\n"), b = override().split("\n");
  assert.ok(b.filter((l) => !a.includes(l)).length <= 6, "lines added");
  assert.ok(a.filter((l) => !b.includes(l)).length <= 6, "web lines changed");
});

test("arrow_drop_down is a bundled icon name", () => {
  assert.ok(knownIcon("arrow_drop_down"));
});
