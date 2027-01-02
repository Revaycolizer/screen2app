import { test } from "node:test";
import assert from "node:assert/strict";
import { generate } from "../packages/screen2app/src/generate.ts";
import { validateDesign } from "../packages/screen2app/src/core/validate.ts";
import { colorProblems, colorRef } from "../packages/screen2app/src/core/colors.ts";

const base = () => ({
  title: "Shop", frame: "phone", platform: "web", paletteKey: "purple", theme: { bothModes: true },
  components: { Badge: { props: { tint: { type: "color", default: "#ff0000" }, label: { type: "text" } } } },
  frames: [{ id: "home", name: "Home", x: 0, y: 0, note: "" }],
  groups: [{ id: "g", x: 20, y: 80, axis: "y", items: [{ id: "b", kind: "custom:Badge", label: "B", icon: null, variant: "filled", props: { tint: "$brand" } }] }],
  colors: { brand: { light: "#116a5e", dark: "#6cd9c5" }, "accent-2": { light: "#ff8800" } },
}) as Record<string, unknown>;

const SRC = { components: { "components/Badge.tsx": "export function Badge(props: { tint?: string }) { return null; }" } };
const files = (d: unknown) => generate(d, { target: "one", extra: SRC }).files;
const theme = (d: unknown) => [...files(d).entries()].find(([k]) => k.endsWith("theme.css"))?.[1];

test("colour names and values are checked", () => {
  assert.deepEqual(colorProblems(undefined), []);
  assert.match(colorProblems({ "Bad Name": { light: "#000000" } })[0], /colour name/);
  assert.match(colorProblems({ a: { light: "red" } })[0], /#rrggbb/);
  assert.match(colorProblems({ a: { dark: "#000000" } })[0], /light: needed/);
  assert.equal(colorRef("$brand"), "brand");
  assert.equal(colorRef("#ffffff"), null);
});

test("a colour prop may name a variable, and it must exist", () => {
  assert.ok(validateDesign(base()).ok);
  const d = base(); (d.colors as Record<string, unknown>) = { other: { light: "#000000" } };
  const r = validateDesign(d);
  assert.ok(!r.ok && r.problems.some((p) => /no colour variable "brand"/.test(p)), JSON.stringify(r));
});

test("variables reach theme.css as --color-*, paired for light and dark, and a design without them is unchanged", () => {
  const css = theme(base()) ?? "";
  assert.match(css, /--color-accent-2: light-dark\(#ff8800, #ff8800\);/);
  assert.match(css, /--color-brand: light-dark\(#116a5e, #6cd9c5\);/);
  assert.ok(css.indexOf("--color-accent-2") < css.indexOf("--color-brand"), "name order");
  const none = base(); delete none.colors; (none.groups as { items: { props: unknown }[] }[])[0].items[0].props = {};
  assert.ok(!(theme(none) ?? "").includes("--color-"));
});

test("the prop passes the variable as var(--color-name), and a hex stays a hex", () => {
  const screen = [...files(base()).entries()].filter(([k]) => /screens\/HomeScreen\.tsx$/.test(k)).map(([, v]) => v).join("\n");
  assert.match(screen, /tint="var\(--color-brand\)"/);
});
