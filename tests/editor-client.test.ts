import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { setProp, moveGroup } from "../packages/editor/src/ops/edit.ts";
import { design, dirty, doRedo, doUndo, edit, history, initial, markSaved } from "../packages/editor/src/client/state.ts";
import { coerce, fieldsFor } from "../packages/editor/src/client/fields.ts";
import { INSERTABLE } from "../packages/editor/src/client/kinds.ts";
import { insertItem } from "../packages/editor/src/ops/insert.ts";
import { build } from "../packages/editor/src/client/build.ts";
import type { Design } from "../packages/editor/src/ops/types.ts";

const pantry = (): Design => JSON.parse(readFileSync(new URL("../examples/pantry/design.json", import.meta.url), "utf8"));
const fresh = () => initial("design.json", pantry(), {});

test("typing in one field within a second is one undo step; a pause or another field is a new one", () => {
  let s = fresh();
  s = edit(s, setProp(design(s), "row-eggs", "label", "E"), null, "k", 1000);
  s = edit(s, setProp(design(s), "row-eggs", "label", "Eg"), null, "k", 1400);
  s = edit(s, setProp(design(s), "row-eggs", "label", "Egg"), null, "k", 1800);
  assert.equal(s.h.past.length, 1);
  s = edit(s, setProp(design(s), "row-eggs", "label", "Eggs!"), null, "k", 5000);
  s = edit(s, setProp(design(s), "row-eggs", "supporting", "x"), null, "other", 5100);
  assert.equal(s.h.past.length, 3);
  assert.equal(design(doUndo(s)).groups.flatMap((g) => g.items).find((i) => i.id === "row-eggs")!.supporting, "10 left");
});

test("dirty follows the saved snapshot: an edit and its undo leave nothing to save", () => {
  let s = fresh();
  assert.equal(dirty(s), false);
  s = edit(s, moveGroup(design(s), "g-home-list", 40, 90));
  assert.equal(dirty(s), true);
  s = doUndo(s);
  assert.deepEqual([dirty(s), history(s)], [false, { undo: false, redo: true }]);
  s = markSaved(doRedo(s));
  assert.deepEqual([dirty(s), s.note], [false, "Saved"]);
});

test("undoing an insert clears the selection that pointed at the new item", () => {
  let s = fresh();
  const r = insertItem(design(s), "button", { frameId: "add" });
  s = edit(s, r.design, r.id);
  assert.equal(s.selected, r.id);
  assert.equal(doUndo(s).selected, null);
  assert.equal(doRedo(doUndo(s)).selected, null, "redo does not bring the selection back by itself");
});

test("inspector fields: every kind has some, values are coerced the way the schema stores them", () => {
  for (const k of INSERTABLE) assert.ok(fieldsFor(k).length > 0, k);
  const f = (k: string) => fieldsFor("listItem").find((x) => x.key === k)!;
  assert.equal(coerce(f("supporting"), ""), undefined);
  assert.equal(coerce(f("icon"), ""), null);
  assert.equal(coerce(f("label"), ""), "");
  assert.equal(coerce(f("checked"), false), undefined);
  assert.equal(coerce(fieldsFor("slider")[1], "30"), 30);
  assert.equal(coerce(fieldsFor("slider")[1], "abc"), undefined);
});

test("build keeps working through a broken design: it reports the problem instead of throwing", () => {
  const ok = build(pantry(), null);
  assert.ok(ok.model && ok.css.length > 0 && ok.problems.length === 0);
  const d = pantry();
  d.groups[0].items[0].kind = "unicorn";
  const bad = build(d, null);
  assert.equal(bad.model, null);
  assert.ok(bad.problems.length >= 1);
});
