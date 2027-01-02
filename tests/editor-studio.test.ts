import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { entries, GROUPS } from "../packages/editor/src/client/catalog.ts";
import { KIND_ICONS } from "../packages/editor/src/client/kind-icons.ts";
import { INSERTABLE } from "../packages/editor/src/client/kinds.ts";
import { other, resolveTheme } from "../packages/editor/src/client/theme.ts";
import { fitZoom } from "../packages/editor/src/client/zoom.ts";

test("theme: a stored choice wins, otherwise the system decides", () => {
  assert.equal(resolveTheme("light", true), "light");
  assert.equal(resolveTheme("dark", false), "dark");
  assert.equal(resolveTheme(null, true), "dark");
  assert.equal(resolveTheme("nonsense", false), "light");
  assert.equal(other("dark"), "light");
});

test("fit: never past 100% and everything stays inside the space", () => {
  assert.equal(fitZoom({ w: 4000, h: 3000 }, { w: 800, h: 600 }), 1);
  const z = fitZoom({ w: 1000, h: 800 }, { w: 2000, h: 900 });
  assert.ok(z <= 0.5 && 2000 * z <= 1000 && 900 * z <= 800);
});

test("fit: stays within the zoom limits and survives an empty size", () => {
  assert.equal(fitZoom({ w: 100, h: 100 }, { w: 9000, h: 9000 }), 0.2);
  assert.equal(fitZoom({ w: 0, h: 0 }, { w: 10, h: 10 }), 0.6);
});

test("insert menu: every insertable kind appears once and has an icon", () => {
  const all = entries("").map((e) => e.kind);
  assert.deepEqual([...all].sort(), [...INSERTABLE].sort());
  for (const k of INSERTABLE) assert.ok(KIND_ICONS[k], `no icon for ${k}`);
});

test("insert menu: groups only name kinds that can be inserted", () => {
  for (const g of GROUPS) for (const k of Object.keys(g.kinds)) assert.ok(INSERTABLE.includes(k), k);
});

test("insert menu: search matches names, split camel-case words and descriptions", () => {
  assert.ok(entries("switch").some((e) => e.kind === "switch"));
  assert.deepEqual(entries("bottom nav").map((e) => e.kind), ["bottomNav"]);
  assert.ok(entries("main action").some((e) => e.kind === "fab"));
  assert.deepEqual(entries("zzzz"), []);
});

/** WCAG contrast of the editor's own text on its surfaces, in both themes */
const css = readFileSync(new URL("../packages/editor/src/client/styles/tokens.css", import.meta.url), "utf8");
const block = (sel: string) => css.split(sel)[1].split("}")[0];
const vars = (b: string) => Object.fromEntries([...b.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
const lum = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
const themes = { light: vars(block(':root, [data-theme="light"] {')), dark: vars(block('[data-theme="dark"], .theme-dark {')) };
const pairs: [string, string][] = [
  ["text", "panel"], ["text", "shell"], ["text", "side"], ["text", "canvas"], ["muted", "panel"], ["muted", "side"], ["muted", "shell"],
  ["hint", "panel"], ["hint", "side"], ["hint", "shell"], ["accent-text", "accent-weak"], ["accent-ink", "accent"],
  ["error", "error-bg"], ["ok", "ok-bg"], ["warn", "warn-bg"], ["text", "field"], ["muted", "field"],
];

for (const name of ["light", "dark"] as const) {
  test(`${name} theme: text is at least 4.5:1 on its surface`, () => {
    const t = themes[name];
    for (const [fg, bg] of pairs) {
      assert.ok(t[fg] && t[bg], `${name}: --${fg} or --${bg} missing`);
      assert.ok(ratio(t[fg], t[bg]) >= 4.5, `${name}: ${fg} on ${bg} is ${ratio(t[fg], t[bg]).toFixed(2)}`);
    }
  });
}
