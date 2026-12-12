// Fonts: request only the icons a design uses, sorted, deterministic; preconnect.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generate } from "../packages/screen2app/src/index.ts";
import { iconHref, iconNames } from "../packages/screen2app/src/targets/one/fonts.ts";
import { parseDesign } from "../packages/screen2app/src/core/parse.ts";

const ICON = "https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@24,400..700,0..1,0&display=block";
const FONT = "https://fonts.googleapis.com/css2?family=Roboto:wght@400&display=swap";
const doc = JSON.parse(readFileSync(new URL("../examples/pantry/design.json", import.meta.url), "utf8"));
const layout = (d = doc) => generate(d, { target: "one", iconFontCss: ICON, fontCss: FONT }).files.get("routes/_layout.web.tsx")!;

test("fonts: icon request carries a sorted icon_names subset derived from the model", () => {
  const names = iconNames(parseDesign(doc));
  assert.deepEqual(names, [...names].sort());
  assert.equal(new Set(names).size, names.length);
  for (const n of ["check", "search", "arrow_back"]) assert.ok(names.includes(n), n);
  assert.ok(layout().includes(`${ICON}&icon_names=${names.join(",")}`));
  assert.equal(layout(), layout());
});

test("fonts: a new icon in the design appears in the request; a foreign URL is untouched", () => {
  const d = structuredClone(doc);
  d.groups[0].items[0].icon2 = "zz_new_icon";
  assert.match(layout(d), /icon_names=[a-z0-9_,]*zz_new_icon/);
  assert.equal(iconHref("https://example.com/x.css", ["a"]), "https://example.com/x.css");
  assert.equal(iconHref(ICON + "&icon_names=x", ["a"]), ICON + "&icon_names=x");
});

test("fonts: both Google hosts are preconnected before the stylesheets", () => {
  const l = layout();
  const i = l.indexOf('rel="preconnect" href="https://fonts.googleapis.com"');
  const g = l.indexOf('rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous"');
  assert.ok(i > 0 && g > i && g < l.indexOf('rel="stylesheet"'), l);
});
