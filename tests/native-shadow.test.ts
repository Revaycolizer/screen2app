// The Android kit override: literal shadow colours and a longhand outline, changed from ui/kit.ts by a few lines.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { copyNative } from "../packages/screen2app/src/targets/one/runtime.ts";
import * as web from "../packages/screen2app/src/targets/one/runtime/ui/kit.ts";
import * as native from "../packages/screen2app/src/targets/one/runtime/native/ui/kit.replace.ts";
import { example, withNative } from "./helpers/native.ts";

const dir = "../packages/screen2app/src/targets/one/runtime/";
const read = (p: string) => readFileSync(new URL(dir + p, import.meta.url), "utf8");

test("ui/kit.ts on Android: no shadow string uses var() or color-mix", () => {
  for (const [k, v] of Object.entries(native.shadow)) assert.ok(!/var\(|color-mix/.test(v), `${k}: ${v}`);
  assert.match(native.shadow.low, /rgb\(0 0 0 \/ 20%\)/);
});

test("the theme file emits the constant shadow colour the override relies on", () => {
  for (const name of ["pantry", "ledger", "trailhead"]) {
    const css = [...withNative(example(name), null).values()].join("\n");
    assert.ok(css.includes("--md-shadow: #000000;"), name);
  }
});

/** variantStyle("outlined") with ONE_PLATFORM set to `platform` (unset when undefined) */
function outlined(platform?: string) {
  const prev = process.env.ONE_PLATFORM;
  if (platform === undefined) delete process.env.ONE_PLATFORM; else process.env.ONE_PLATFORM = platform;
  try { return native.variantStyle("outlined"); } finally {
    if (prev === undefined) delete process.env.ONE_PLATFORM; else process.env.ONE_PLATFORM = prev;
  }
}

test("outlined keeps the web shorthand border on web and uses longhand properties off web", () => {
  const w = outlined("web");
  assert.match(String(w.border), /^1px solid var\(--md-outline/);
  assert.equal("borderWidth" in w, false);
  const o = outlined("android");
  assert.equal(o.borderStyle, "solid");
  assert.equal(o.borderWidth, 1);
  assert.match(String(o.borderColor), /--md-outline/);
  assert.equal("border" in o, false);
});

test("other variants equal the web kit", () => {
  for (const v of ["filled", "tonal", "elevated", "text"]) assert.deepEqual(native.variantStyle(v), web.variantStyle(v), v);
});

test("the override differs from ui/kit.ts by at most eight lines and ships as ui/kit.ts", () => {
  const a = read("ui/kit.ts").split("\n"), b = read("native/ui/kit.replace.ts").split("\n").slice(1);
  assert.equal(b.length, a.length);
  assert.ok(a.filter((line, i) => line !== b[i]).length <= 8);
  assert.equal(copyNative().get("ui/kit.ts"), read("native/ui/kit.replace.ts"));
});

test("every export of the web kit exists in the override", () => {
  for (const k of Object.keys(web)) assert.ok(k in native, k);
});
