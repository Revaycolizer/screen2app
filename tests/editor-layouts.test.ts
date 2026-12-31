import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { addLarge, largeFrame, removeLarge, screenFrames, setLarge } from "../packages/editor/src/ops/layouts.ts";
import { addScreen, removeScreen } from "../packages/editor/src/ops/screens.ts";
import { build } from "../packages/editor/src/client/build.ts";
import { ownedAll, ownedIds } from "../packages/editor/src/client/owned.ts";
import type { Design } from "../packages/editor/src/ops/types.ts";

const pantry = (): Design => JSON.parse(readFileSync(new URL("../examples/pantry/design.json", import.meta.url), "utf8"));
const model = (d: Design) => {
  const b = build(d, null);
  assert.deepEqual(b.problems, []);
  return b.model!;
};
const home = (d: Design) => model(d).screens.find((s) => s.id === "home")!;

test("an empty Large layout sits under its screen and builds", () => {
  const d = pantry();
  const r = addLarge(d, "home");
  const f = largeFrame(r.design, "home")!;
  assert.deepEqual([f.id, f.of, f.size, f.w, f.h], ["home-large", "home", "large", 1280, 800]);
  assert.ok(f.y > 892, "below the phone frame");
  assert.equal(screenFrames(r.design).length, 4, "it is not a screen");
  assert.equal(home(r.design).large?.w, 1280);
  assert.deepEqual(home(r.design).large?.nodes, []);
  assert.equal(d.frames.length, 4, "the input is not changed");
  assert.throws(() => addLarge(r.design, "home"), /already has a large layout/);
  assert.throws(() => addLarge(d, "nowhere"), /no screen/);
});

test("a copy of the phone layout is a starting point: moved into the Large frame, new ids, wide bars span it", () => {
  const d = pantry();
  const before = home(d);
  const r = addLarge(d, "home", { owned: ownedIds(before), width: before.w });
  const after = home(r.design);
  assert.ok(after.large && after.large.nodes.length > 0);
  assert.equal(ownedIds(after.large).size, ownedIds(before).size);
  const ids = new Set([...ownedIds(after), ...ownedIds(after.large)]);
  assert.equal(ids.size, ownedIds(after).size + ownedIds(after.large).size, "no id is shared by the two layouts");
  const parts = after.large.nodes.flatMap((n) => (n.type === "group" ? n.parts : []));
  assert.equal(parts.find((p) => p.kind === "topAppBar")!.size, 1280 - 96, "the bar spans the room beside the rail");
  assert.equal(parts.some((p) => p.kind === "bottomNav"), false, "the bottom bar is gone");
  const rail = parts.find((p) => p.kind === "navRail")!;
  assert.deepEqual([rail.tabs.length, rail.selected, rail.size2], [3, 0, 800], "the bottom bar became a rail down the left edge");
  const list = after.large.nodes.flatMap((n) => (n.type === "list" ? n.list.rows : [])); // Home's rows are a generated list
  assert.ok(list.length > 0 && list.every((p) => p.size === 640), "rows get the column width");
  const fab = after.large.nodes.find((n) => n.type === "group" && n.parts[0].kind === "fab")!;
  assert.ok(fab.box.x + fab.box.w >= 1280 - 24 - 1, "the add button is at the right edge");
  assert.deepEqual(after.nodes, before.nodes, "the phone layout is unchanged");
});

test("a copy drops validation, which a Large layout cannot hold", () => {
  const d = pantry();
  const field = d.groups.flatMap((g) => g.items).find((i) => i.kind === "textField")!;
  field["x-validate"] = { required: true };
  const r = addLarge(d, "add", { owned: ownedIds(model(d).screens.find((s) => s.id === "add")!), width: 412 });
  assert.equal(JSON.stringify(r.design).split("x-validate").length - 1, 1, "only the original keeps it");
  assert.deepEqual(build(r.design, null).problems, []);
});

test("remove the Large layout: its frame and parts go, the phone stays", () => {
  const d = pantry();
  const s = home(d);
  const withLarge = addLarge(d, "home", { owned: ownedIds(s), width: s.w }).design;
  const large = home(withLarge).large!;
  const next = removeLarge(withLarge, "home", ownedIds(large));
  assert.deepEqual(next, d);
  assert.throws(() => removeLarge(d, "home", new Set()), /no large layout/);
});

test("delete a screen takes its Large layout with it; a new screen is placed by screens only", () => {
  const d = pantry();
  const s = home(d);
  const withLarge = addLarge(d, "home", { owned: ownedIds(s), width: s.w }).design;
  const m = home(withLarge);
  const gone = removeScreen(withLarge, "home", ownedAll(m));
  assert.equal(gone.frames.some((f) => f.id === "home" || f.of === "home"), false);
  assert.deepEqual(build(gone, null).problems, []);
  const last = screenFrames(withLarge).reduce((a, f) => (f.x > a.x ? f : a));
  assert.equal(addScreen(withLarge, "New", 492).design.frames.at(-1)!.x, last.x + 492);
});

test("resize a Large layout: positive numbers only", () => {
  const d = addLarge(pantry(), "home").design;
  const f = largeFrame(setLarge(d, "home", { w: 1440.4, h: 900 }), "home")!;
  assert.deepEqual([f.w, f.h], [1440, 900]);
  const same = largeFrame(setLarge(d, "home", { w: -5, h: NaN }), "home")!;
  assert.deepEqual([same.w, same.h], [1280, 800]);
});
