// Design JSON must not inject CSS into theme/theme.css.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generate } from "../packages/screen2app/src/index.ts";
import { parseDesign } from "../packages/screen2app/src/core/parse.ts";
import { themeCss } from "../packages/screen2app/src/targets/one/themecss.ts";

const base = JSON.parse(readFileSync(new URL("../examples/pantry/design.json", import.meta.url), "utf8"));
const css = (doc: unknown, family: string | null = null) => themeCss(parseDesign(doc), family);
const withPalette = (k: string, v: string) => ({ ...base, customPalette: { ...base.customPalette, [k]: v } });

test("title with */ stays inside one CSS comment", () => {
  const out = css({ ...base, title: "T */ body{background:url(//evil.example/x)} /*" });
  const first = out.split("\n")[0];
  assert.equal(first.match(/\*\//g)?.length, 1, first);
  assert.ok(!out.split("\n").slice(1).join("\n").includes("evil.example"));
});

test("palette role that is not #rrggbb is rejected, with the role named", () => {
  const evil = "red; } body{background:url(//evil.example/p)} :root{--x:";
  assert.throws(() => parseDesign(withPalette("primary", evil)), /customPalette\.primary: must be #rrggbb/);
  for (const bad of ["red", "#fff", "#12345g", "#1234567", "rgb(0,0,0)", ""]) assert.throws(() => parseDesign(withPalette("surface", bad)), /customPalette\.surface/, bad);
  assert.throws(() => generate(withPalette("onError", "x;}"), { target: "one" }), /onError/);
  assert.ok(css(base).includes("--md-primary: light-dark(#"));
});

test("icon font family is allow-listed", () => {
  for (const bad of ["x'; } body{background:url(//evil.example)} /*", "a;b", "a/b", "", "x".repeat(41)]) assert.throws(() => css(base, bad), /not allowed/, bad);
  assert.ok(css(base, "Material Symbols Rounded").includes("--md-icon-font: 'Material Symbols Rounded', sans-serif;"));
});
