import { test } from "node:test";
import assert from "node:assert/strict";
import { colorUses, dropColor, putColor, renameColor, setItemColor } from "../packages/editor/src/ops/colors.ts";
import type { Design } from "../packages/editor/src/ops/types.ts";

const design = (): Design => putColor({
  title: "Shop",
  frames: [{ id: "home", name: "Home", x: 0, y: 0 }],
  groups: [{ id: "g", x: 0, y: 0, axis: "y", items: [
    { id: "b", kind: "button", label: "Buy", icon: null, variant: "filled" },
    { id: "t", kind: "text", label: "$brand", icon: null, variant: "filled" },
  ] }],
} as Design, "brand", { light: "#116a5e" });

const colorsOf = (d: Design, id: string) => d.groups[0].items.find((i) => i.id === id)?.colors;

test("a part's colour is set, replaced and cleared, and an empty colors block is dropped", () => {
  let d = setItemColor(design(), "b", "fill", "$brand");
  d = setItemColor(d, "b", "ink", "#ffffff");
  assert.deepEqual(colorsOf(d, "b"), { fill: "$brand", ink: "#ffffff" });
  d = setItemColor(d, "b", "fill", null);
  assert.deepEqual(colorsOf(d, "b"), { ink: "#ffffff" });
  d = setItemColor(d, "b", "ink", null);
  assert.ok(!("colors" in d.groups[0].items[0]));
  assert.equal(colorsOf(setItemColor(design(), "t", "ink", "#000000"), "b"), undefined);
});

test("a part using a variable counts as a use: delete is refused, rename follows", () => {
  const d = setItemColor(design(), "b", "fill", "$brand");
  assert.deepEqual(colorUses(d, "brand"), [{ id: "b", prop: "fill" }]);
  assert.match(dropColor(d, "brand") as string, /used by 1 prop/);
  const r = renameColor(d, "brand", "primary-2") as Design;
  assert.deepEqual(colorsOf(r, "b"), { fill: "$primary-2" });
  assert.equal(r.groups[0].items[1].label, "$brand");
});
