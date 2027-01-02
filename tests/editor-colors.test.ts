import { test } from "node:test";
import assert from "node:assert/strict";
import { colorList, colorUses, dropColor, freeName, putColor, renameColor } from "../packages/editor/src/ops/colors.ts";
import type { Design } from "../packages/editor/src/ops/types.ts";

const design = (): Design => ({
  title: "Shop",
  components: { Badge: { props: { tint: { type: "color" }, label: { type: "text" } } } },
  frames: [{ id: "home", name: "Home", x: 0, y: 0 }],
  groups: [{ id: "g", x: 0, y: 0, axis: "y", items: [{ id: "b", kind: "custom:Badge", label: "B", icon: null, variant: "filled", props: { tint: "$brand", label: "$brand" } }] }],
  colors: { brand: { light: "#116a5e" } },
});

test("a colour is added, listed in name order, and a design with none has no colors key", () => {
  let d = putColor(design(), "accent", { light: "#ff8800", dark: "#ffaa33" });
  assert.deepEqual(colorList(d).map(([n]) => n), ["accent", "brand"]);
  assert.equal(freeName(d), "color-1");
  const none = dropColor(putColor({ ...design(), groups: [], colors: undefined }, "x", { light: "#000000" }), "x") as Design;
  assert.ok(!("colors" in none));
  assert.equal(d.title, "Shop");
});

test("only colour props count as uses, not a text prop that happens to say $brand", () => {
  assert.deepEqual(colorUses(design(), "brand"), [{ id: "b", prop: "tint" }]);
});

test("a colour in use cannot be deleted, and the reason says how many", () => {
  assert.match(dropColor(design(), "brand") as string, /used by 1 prop/);
});

test("renaming moves every use, refuses a taken or invalid name, and leaves the text prop alone", () => {
  const r = renameColor(design(), "brand", "primary-2") as Design;
  assert.deepEqual(colorList(r).map(([n]) => n), ["primary-2"]);
  const props = r.groups[0].items[0].props as Record<string, string>;
  assert.equal(props.tint, "$primary-2");
  assert.equal(props.label, "$brand");
  assert.match(renameColor(putColor(design(), "other", { light: "#000000" }), "brand", "other") as string, /taken/);
  assert.match(renameColor(design(), "brand", "Bad Name") as string, /lowercase/);
});
