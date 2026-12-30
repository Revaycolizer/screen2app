import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { deleteItem, duplicateItem, moveGroup, setProp } from "../packages/editor/src/ops/edit.ts";
import { allIds, locate } from "../packages/editor/src/ops/find.ts";
import type { Design } from "../packages/editor/src/ops/types.ts";

const pantry = (): Design => JSON.parse(readFileSync(new URL("../examples/pantry/design.json", import.meta.url), "utf8"));

test("setProp changes one field and leaves the input alone", () => {
  const d = pantry();
  const before = JSON.stringify(d);
  const next = setProp(d, "row-eggs", "label", "Free-range eggs");
  assert.equal(locate(next, "row-eggs")!.item.label, "Free-range eggs");
  assert.equal(JSON.stringify(d), before);
});

test("setProp undefined removes the field; id and kind are refused; unknown ids throw", () => {
  const next = setProp(pantry(), "row-eggs", "supporting", undefined);
  assert.equal("supporting" in locate(next, "row-eggs")!.item, false);
  assert.throws(() => setProp(pantry(), "row-eggs", "id", "x"), /cannot be changed/);
  assert.throws(() => setProp(pantry(), "row-eggs", "kind", "card"), /cannot be changed/);
  assert.throws(() => setProp(pantry(), "nope", "label", "x"), /no item/);
});

test("deleteItem removes the item and drops a group that became empty", () => {
  const d = pantry();
  const rows = locate(d, "row-eggs")!.group.items.length;
  const one = deleteItem(d, "row-eggs");
  assert.equal(locate(one, "row-eggs"), null);
  const gid = locate(d, "row-eggs")!.group.id;
  assert.equal(one.groups.find((g) => g.id === gid)!.items.length, rows - 1);
  const bar = deleteItem(d, "home-bar");
  assert.equal(bar.groups.some((g) => g.id === "g-home-bar"), false);
});

test("duplicateItem inserts a copy after the original with a unique id", () => {
  const d = pantry();
  const { design, id } = duplicateItem(d, "row-eggs");
  const f = locate(design, id)!;
  assert.equal(f.item.label, locate(d, "row-eggs")!.item.label);
  assert.equal(f.index, locate(design, "row-eggs")!.index + 1);
  assert.equal(allIds(design).size, allIds(d).size + 1);
  assert.notEqual(duplicateItem(design, "row-eggs").id, id);
});

test("moveGroup rounds to whole dp", () => {
  const next = moveGroup(pantry(), "g-home-list", 20.4, 160.6);
  const g = next.groups.find((x) => x.id === "g-home-list")!;
  assert.deepEqual([g.x, g.y], [20, 161]);
  assert.throws(() => moveGroup(pantry(), "nope", 0, 0), /no group/);
});
