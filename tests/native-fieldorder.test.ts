// Which text field is the last of its screen: the Android keyboard shows "done" there and "next" elsewhere.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { parseDesign } from "../packages/screen2app/src/core/parse.ts";
import type { Model, Node, Part } from "../packages/screen2app/src/core/model.ts";
import { fieldOrderSource, lastTextFields } from "../packages/screen2app/src/targets/one/native/fieldorder.ts";
import { example, withNative } from "./helpers/native.ts";
import { mkTmp } from "./helpers/tmp.ts";

const model = (name: string) => parseDesign(example(name));
const seed = model("pantry").screens[0]!.nodes.flatMap((n) => (n.type === "group" ? n.parts : []))[0]!;
const part = (id: string, kind: string): Part => ({ ...seed, id, kind });
const group = (id: string, x: number, y: number, parts: Part[]): Node => ({ type: "group", id, axis: "y", box: { x, y, w: 100, h: 56 }, parts });
const synthetic = (nodes: Node[]): Model => {
  const m = model("pantry");
  return { ...m, screens: [{ ...m.screens[0]!, nodes }] };
};

test("the last text field of each screen, on the shipped designs", () => {
  assert.deepEqual(lastTextFields(model("ledger")), ["amt-field", "det-date", "inv-date"]);
  assert.deepEqual(lastTextFields(model("pantry")), ["f-qty"]);
  assert.deepEqual(lastTextFields(model("trailhead")), []);
});

test("other inputs do not count: only the second text field is last", () => {
  const m = synthetic([group("g", 0, 0, [part("a", "textField"), part("s", "select"), part("b", "textField"), part("w", "switch")])]);
  assert.deepEqual(lastTextFields(m), ["b"]);
});

test("order is by position, not by the order of the node list", () => {
  const low = group("low", 0, 200, [part("low-f", "textField")]);
  const high = group("high", 0, 10, [part("high-f", "textField")]);
  assert.deepEqual(lastTextFields(synthetic([low, high])), ["low-f"]);
});

test("equal y: the greater x is last", () => {
  const left = group("l", 0, 50, [part("left", "textField")]);
  const right = group("r", 120, 50, [part("right", "textField")]);
  assert.deepEqual(lastTextFields(synthetic([right, left])), ["right"]);
});

test("the generated source maps every last field to true", async () => {
  const dir = mkTmp(join(process.env.TMPDIR ?? "/tmp", "fo-"));
  writeFileSync(join(dir, "fieldorder.ts"), fieldOrderSource(model("ledger")));
  const mod = (await import(join(dir, "fieldorder.ts"))) as { lastField: Record<string, boolean> };
  assert.deepEqual(Object.keys(mod.lastField).sort(), lastTextFields(model("ledger")));
  assert.ok(Object.values(mod.lastField).every((v) => v === true));
});

test("the file is in the native tree only, and stays short", () => {
  assert.ok(!withNative(example("pantry"), null).has("native/fieldorder.ts"));
  const text = withNative(example("pantry")).get("native/fieldorder.ts");
  assert.ok(text, "native/fieldorder.ts missing");
  assert.ok(text.split("\n").length <= 100);
});
