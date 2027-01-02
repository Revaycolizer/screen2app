import { test } from "node:test";
import assert from "node:assert/strict";
import { generate } from "../packages/screen2app/src/generate.ts";
import { validateDesign } from "../packages/screen2app/src/core/validate.ts";
import { partColorProblems, rolesOf, tintVars } from "../packages/screen2app/src/core/partcolors.ts";

const design = (colors?: unknown, variant = "filled") => ({
  title: "Shop", frame: "phone", platform: "web", paletteKey: "purple", theme: { bothModes: true },
  colors: { brand: { light: "#116a5e", dark: "#6cd9c5" } },
  frames: [{ id: "home", name: "Home", x: 0, y: 0, note: "" }],
  groups: [{ id: "g", x: 20, y: 80, axis: "y", items: [
    { id: "b", kind: "button", label: "Buy", icon: null, variant, ...(colors ? { colors } : {}) },
    { id: "t", kind: "text", label: "Hello", icon: null, variant: "filled" },
  ] }],
}) as Record<string, unknown>;
const home = (d: unknown) => [...generate(d, { target: "one" }).files.entries()].find(([k]) => /screens\/HomeScreen\.tsx$/.test(k))![1];

test("the roles a part draws with follow its kind and look", () => {
  assert.deepEqual(rolesOf("button", "filled"), { fill: ["primary"], ink: ["onPrimary"] });
  assert.deepEqual(rolesOf("button", "outlined"), { fill: [], ink: ["primary"] });
  assert.deepEqual(rolesOf("box", "filled", "surfaceContainerHigh")?.fill, ["surfaceContainerHigh"]);
  assert.deepEqual(rolesOf("dialog", "filled")?.fill, ["surfaceContainerHigh"]);
  assert.equal(rolesOf("image", "filled"), null);
});

test("part colours are checked: known slots, a look that has them, #rrggbb or an existing variable", () => {
  const it = (colors: unknown, kind = "button", variant = "filled") => ({ kind, variant, colors });
  assert.deepEqual(partColorProblems(it({ fill: "#ff0000", ink: "$brand" }), { brand: {} }), []);
  assert.match(partColorProblems(it({ fill: "red" }), {})[0], /#rrggbb or a variable/);
  assert.match(partColorProblems(it({ fill: "$nope" }), {})[0], /no colour variable "nope"/);
  assert.match(partColorProblems(it({ glow: "#ffffff" }), {})[0], /"fill" and "ink"/);
  assert.match(partColorProblems(it({ fill: "#ffffff" }, "button", "outlined"), {})[0], /no fill to colour/);
  assert.match(partColorProblems(it({ fill: "#ffffff" }, "image"), {})[0], /no fill to colour/);
  assert.ok(!validateDesign(design({ fill: "$nope" }) as never).ok);
  assert.ok(validateDesign(design({ fill: "$brand", ink: "#ffffff" }) as never).ok);
});

test("a tinted part is wrapped in <Tint> with its roles, and only that part", () => {
  const src = home(design({ fill: "$brand", ink: "#ffffff" }));
  assert.match(src, /<Tint vars=\{\{"--md-primary":"var\(--color-brand\)","--md-onPrimary":"#ffffff"\}\}>\s*<Button /);
  assert.equal((src.match(/<Tint /g) ?? []).length, 1);
  assert.match(src, /import \{ Tint \}/);
  const files = generate(design({ fill: "#ff0000" }), { target: "one" }).files;
  assert.ok([...files.keys()].some((k) => k.endsWith("ui/Tint.tsx")));
});

test("a design with no part colours has no Tint, and a look without the slot ignores a stale colour", () => {
  const plain = generate(design(), { target: "one" }).files;
  assert.ok(![...plain.keys()].some((k) => k.endsWith("Tint.tsx")));
  assert.ok(!home(design()).includes("Tint"));
  assert.equal(tintVars("button", "outlined", null, { fill: "#ff0000" }), null);
  assert.deepEqual(tintVars("button", "outlined", null, { ink: "$brand" }), { "--md-primary": "var(--color-brand)" });
});
