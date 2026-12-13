// The Android icon files: colour mapping, the unknown-name guard, and what ships in a native tree.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { generate } from "../packages/screen2app/src/index.ts";
import { iconNames } from "../packages/screen2app/src/targets/one/fonts.ts";
import { resolveColor } from "../packages/screen2app/src/targets/one/runtime/native/ui/iconColor.tsx";
import { example, withNative } from "./helpers/native.ts";

const UI = "../packages/screen2app/src/targets/one/runtime/";
const src = (p: string) => readFileSync(new URL(UI + p, import.meta.url), "utf8");
const P = { light: { onSurface: "#111111", primary: "#aa0000" }, dark: { onSurface: "#eeeeee", primary: "#ff8888" } };

test("resolveColor: var, hex, unknown and dark", () => {
  assert.equal(resolveColor("var(--md-primary)", P, "both", false), "#aa0000");
  assert.equal(resolveColor("var(--md-primary)", P, "both", true), "#ff8888");
  assert.equal(resolveColor("#12ab34", P, "both", true), "#12ab34");
  assert.equal(resolveColor(undefined, P, "both", false), "#111111");
  assert.equal(resolveColor("color-mix(in srgb, red 50%, blue)", P, "both", true), "#eeeeee");
  assert.equal(resolveColor("var(--md-nope)", P, "both", false), "#111111");
});

test("resolveColor: a light-only or dark-only theme ignores the system", () => {
  assert.equal(resolveColor("var(--md-primary)", P, "light", true), "#aa0000");
  assert.equal(resolveColor("var(--md-primary)", P, "dark", false), "#ff8888");
});

test("a native tree carries the icon files and they fetch nothing", () => {
  const files = withNative(example("pantry"));
  for (const f of ["ui/IconAndroid.tsx", "ui/IconGuard.tsx", "ui/iconColor.tsx"]) {
    assert.ok(files.has(f), f);
    assert.doesNotMatch(files.get(f)!, /https?:|fetch\(/, f);
  }
});

test("IconGuard is an error boundary", () => {
  assert.match(src("native/ui/IconGuard.tsx"), /static getDerivedStateFromError/);
});

test("the Pantry design uses 26 distinct icon names", () => {
  const names = iconNames(generate(example("pantry"), { target: "one" }).model);
  assert.equal(names.length, 26);
  assert.equal(new Set(names).size, 26);
});

test("IconAndroid takes the same props as the web Icon", () => {
  const type = (t: string) => /export type IconProps = [^\n]+/.exec(t)?.[0];
  assert.ok(type(src("ui/Icon.tsx")));
  assert.equal(type(src("native/ui/IconAndroid.tsx")), type(src("ui/Icon.tsx")));
});
