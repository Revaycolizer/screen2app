// Editing a part's links (where a press goes) and its own list of items, in the design file.
import { test } from "node:test";
import assert from "node:assert/strict";
import { addEntry, entriesOf, removeEntry, renameEntry } from "../packages/editor/src/ops/items.ts";
import { linkAt, setLink, slotsOf, targets } from "../packages/editor/src/ops/links.ts";
import { locate } from "../packages/editor/src/ops/find.ts";
import type { Design } from "../packages/editor/src/ops/types.ts";
import { validateDesign } from "../packages/screen2app/src/core/validate.ts";
import { pantry } from "./helpers/flow.ts";

const d = () => pantry() as unknown as Design;
const item = (design: Design, id: string) => locate(design, id)!.item;
const kindId = (design: Design, kind: string) => design.groups.flatMap((g) => g.items).find((i) => i.kind === kind)!.id;

test("which places a part can send a press follows the kinds the generator wires", () => {
  const x = d();
  assert.deepEqual(slotsOf(item(x, kindId(x, "button"))).map((s) => s.key), ["action"]);
  assert.deepEqual(slotsOf(item(x, kindId(x, "topAppBar"))).map((s) => s.key), ["icon", "icon2"]);
  const nav = item(x, kindId(x, "bottomNav"));
  assert.deepEqual(slotsOf(nav).map((s) => s.key), (nav.tabs as unknown[]).map((_, i) => `tab:${i}`));
  assert.deepEqual(slotsOf(item(x, kindId(x, "switch"))), []);
  assert.ok(targets(x).some((t) => t.id === "back") && targets(x).some((t) => t.id === "settings"));
});

test("a link is set, read back, changed and removed, and the design stays valid", () => {
  let x = d();
  const id = kindId(x, "button");
  x = setLink(x, id, "action", { to: "settings", transition: "fade" });
  assert.deepEqual(linkAt(item(x, id), "action"), { to: "settings", transition: "fade" });
  assert.ok(validateDesign(x).ok);
  x = setLink(x, id, "action", { to: "back", transition: "none" });
  assert.equal(linkAt(item(x, id), "action")?.to, "back");
  x = setLink(x, id, "action", null);
  assert.equal(item(x, id).action, undefined);
  const nav = kindId(x, "bottomNav");
  x = setLink(x, nav, "tab:1", { to: "settings", transition: "fade" });
  assert.equal(linkAt(item(x, nav), "tab:1")?.to, "settings");
  assert.ok(validateDesign(x).ok);
});

test("a link to nowhere, with an unknown transition, or on a part that cannot link, is refused", () => {
  const x = d();
  const id = kindId(x, "button");
  assert.throws(() => setLink(x, id, "action", { to: "nope", transition: "fade" }), /no screen "nope"/);
  assert.throws(() => setLink(x, id, "action", { to: "back", transition: "spin" }), /unknown transition/);
  assert.throws(() => setLink(x, kindId(x, "switch"), "action", { to: "back", transition: "none" }), /has no "action" link/);
  assert.throws(() => setLink(x, id, "icon", null), /has no "icon" link/);
});

test("entries: rename, add with a default, remove keeps the links of the others in place, and a list keeps one", () => {
  let x = d();
  const nav = kindId(x, "bottomNav");
  const n = entriesOf(item(x, nav)).length;
  x = renameEntry(x, nav, 0, { label: "Start" });
  assert.equal(entriesOf(item(x, nav))[0].label, "Start");
  x = addEntry(x, nav);
  assert.equal(entriesOf(item(x, nav)).length, n + 1);
  assert.match(entriesOf(item(x, nav)).at(-1)!.label, /^Item /);
  x = setLink(x, nav, "tab:0", { to: "settings", transition: "fade" });
  x = setLink(x, nav, "tab:2", { to: "back", transition: "none" });
  x = removeEntry(x, nav, 1);
  assert.equal(linkAt(item(x, nav), "tab:0")?.to, "settings");
  assert.equal(linkAt(item(x, nav), "tab:1")?.to, "back", "the link of entry 2 moved up to entry 1");
  assert.equal(linkAt(item(x, nav), "tab:2"), null);
  assert.ok(validateDesign(x).ok);
  let one = x;
  while (entriesOf(item(one, nav)).length > 1) one = removeEntry(one, nav, 0);
  assert.throws(() => removeEntry(one, nav, 0), /keeps at least 1/);
  assert.throws(() => addEntry(x, kindId(x, "switch")), /has no list/);
});

test("removing the selected entry of a select or tab row keeps `selected` inside the list", () => {
  let x = d();
  const sel = kindId(x, "select");
  x = addEntry(addEntry(x, sel), sel);
  const last = entriesOf(item(x, sel)).length - 1;
  (item(x, sel) as Record<string, unknown>).selected = last;
  x = removeEntry(x, sel, last);
  assert.ok((item(x, sel).selected as number) <= entriesOf(item(x, sel)).length - 1);
});
