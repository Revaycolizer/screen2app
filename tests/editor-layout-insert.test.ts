import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { addLarge, largeFrame } from "../packages/editor/src/ops/layouts.ts";
import { insertItem } from "../packages/editor/src/ops/insert.ts";
import { build } from "../packages/editor/src/client/build.ts";
import { extent } from "../packages/editor/src/client/zoom.ts";
import type { Design } from "../packages/editor/src/ops/types.ts";

const pantry = (): Design => JSON.parse(readFileSync(new URL("../examples/pantry/design.json", import.meta.url), "utf8"));
const model = (d: Design) => build(d, null).model!;

test("inserting a bar in a Large layout spans it; a button does not; the phone is as before", () => {
  const d = addLarge(pantry(), "home").design;
  const id = largeFrame(d, "home")!.id;
  const bar = insertItem(d, "topAppBar", { frameId: id });
  const g = bar.design.groups.at(-1)!;
  assert.equal(g.items[0].size, 1280);
  assert.equal(g.x, largeFrame(d, "home")!.x);
  const btn = insertItem(d, "button", { frameId: id }).design.groups.at(-1)!;
  assert.equal(btn.items[0].size, undefined);
  const phone = insertItem(d, "topAppBar", { frameId: "home" }).design.groups.at(-1)!;
  assert.equal(phone.items[0].size, undefined);
  assert.deepEqual(build(bar.design, null).problems, []);
});

test("the drawing is as big as both layouts need", () => {
  const d = pantry();
  const before = extent(model(d), d);
  const w = addLarge(d, "home").design;
  const after = extent(model(w), w);
  assert.ok(after.h > before.h && after.w >= before.w);
  const f = largeFrame(w, "home")!;
  assert.ok(after.h >= (f.y as number) + 800);
});
