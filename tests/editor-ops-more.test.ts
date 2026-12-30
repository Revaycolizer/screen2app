import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { insertItem, newItem } from "../packages/editor/src/ops/insert.ts";
import { canRedo, canUndo, commit, redo, start, undo } from "../packages/editor/src/ops/history.ts";
import { allIds, locate } from "../packages/editor/src/ops/find.ts";
import { generate } from "../packages/screen2app/src/index.ts";
import type { Design } from "../packages/editor/src/ops/types.ts";

const pantry = (): Design => JSON.parse(readFileSync(new URL("../examples/pantry/design.json", import.meta.url), "utf8"));

test("newItem has every field the schema requires and a unique id", () => {
  const d = pantry();
  const a = newItem(d, "iconButton");
  assert.deepEqual(Object.keys(a).sort(), ["icon", "id", "kind", "label", "variant"]);
  assert.equal(a.icon, null);
  assert.ok(!allIds(d).has(a.id));
});

test("insertItem into a group appends; with a frame it starts a new group on that screen", () => {
  const d = pantry();
  const into = insertItem(d, "listItem", { groupId: "g-home-list" });
  const g = into.design.groups.find((x) => x.id === "g-home-list")!;
  assert.equal(g.items[g.items.length - 1].id, into.id);
  const fresh = insertItem(d, "button", { frameId: "add" });
  const group = fresh.design.groups.find((x) => x.items.some((i) => i.id === fresh.id))!;
  const frame = d.frames.find((f) => f.id === "add")!;
  assert.deepEqual([group.x, group.y, group.axis], [frame.x + 16, frame.y + 100, "y"]);
  assert.throws(() => insertItem(d, "button", { frameId: "nope" }), /no screen/);
  assert.throws(() => insertItem(d, "button", { groupId: "nope" }), /no group/);
});

test("an inserted node is accepted by the generator (the screen2app validator)", () => {
  const { design } = insertItem(pantry(), "button", { frameId: "add" });
  assert.ok(generate(design, { target: "one" }).files.size > 0);
  assert.ok(locate(design, "button"));
});

test("history: commit, undo, redo; an unchanged commit is not recorded", () => {
  let h = start(1);
  h = commit(h, 2);
  h = commit(h, 2);
  h = commit(h, 3);
  assert.deepEqual([h.present, h.past.length, canUndo(h), canRedo(h)], [3, 2, true, false]);
  h = undo(undo(h));
  assert.deepEqual([h.present, canUndo(h), canRedo(h)], [1, false, true]);
  assert.equal(undo(h), h);
  h = redo(h);
  assert.equal(h.present, 2);
  assert.equal(commit(h, 9).future.length, 0, "a new edit clears redo");
});
