// An accordion: sections with a title and a body that open one at a time; drawn by the kit or by One's Accordion.
import { test } from "node:test";
import assert from "node:assert/strict";
import { generate } from "../packages/screen2app/src/index.ts";
import { iconNames } from "../packages/screen2app/src/targets/one/fonts.ts";
import { defaultSize } from "../packages/screen2app/src/core/kinds.ts";
import { validateDesign } from "../packages/screen2app/src/core/validate.ts";
import { INSERTABLE } from "../packages/editor/src/client/kinds.ts";
import { fieldsFor } from "../packages/editor/src/client/fields.ts";
import { insertItem } from "../packages/editor/src/ops/insert.ts";
import { addEntry, entriesOf, renameEntry, LISTED } from "../packages/editor/src/ops/items.ts";
import { locate } from "../packages/editor/src/ops/find.ts";
import type { Design } from "../packages/editor/src/ops/types.ts";
import { pantry } from "./helpers/flow.ts";

const SECTIONS = [{ label: "Shipping", icon: null, text: "Two days." }, { label: "Returns", icon: null, text: "Thirty days." }];
const design = (source?: "one") => {
  const d = pantry();
  const f = d.frames.find((x) => x.id === "add") as { x: number; y: number };
  d.groups.push({ id: "g-acc", x: f.x + 16, y: f.y + 400, axis: "y", items: [{ id: "faq", kind: "accordion", label: "", supporting: null, variant: "filled", icon: null, tabs: SECTIONS, selected: 0, ...(source ? { source } : {}) }] });
  return d;
};
const gen = (d: unknown) => generate(d as never, { target: "one", pageSize: 2 });
const screens = (f: Map<string, string>) => [...f].filter(([k]) => k.startsWith("screens/")).map(([, v]) => v).join("\n");

test("an accordion is drawn by the kit with its sections, bodies and open section", () => {
  const { files } = gen(design());
  const s = screens(files);
  assert.match(s, /<Accordion /);
  assert.match(s, /Shipping/);
  assert.ok(/Thirty days\./.test(s) && /open=\{0\}/.test(s));
  assert.ok(files.has("ui/Accordion.tsx") && !files.has("ui/OneAccordion.tsx") && !/Unsupported/.test(s));
});

test("source one draws it with One's Accordion, sharing the kit's look", () => {
  const { files } = gen(design("one"));
  assert.match(screens(files), /<OneAccordion /);
  assert.match(files.get("ui/OneAccordion.tsx")!, /UI\.Accordion\.Root/);
  assert.ok(files.has("ui/Accordion.tsx"), "the kit file holds the shared styles");
  assert.ok(validateDesign(design("one")).ok);
});

test("a design without one ships no accordion files, and asks for the chevron icon only when it has one", () => {
  const { files } = gen(pantry());
  assert.ok(!files.has("ui/Accordion.tsx") && !files.has("ui/OneAccordion.tsx"));
  const icons = (d: unknown) => iconNames(gen(d).model);
  assert.ok(!icons(pantry()).includes("expand_more") && icons(design()).includes("expand_more"));
});

test("its size grows with the sections, and the editor can insert, draw and edit it", () => {
  assert.deepEqual(defaultSize({ kind: "accordion", label: "", icon: null, tabs: SECTIONS }), { w: 380, h: 112 });
  assert.ok(INSERTABLE.includes("accordion"));
  assert.deepEqual(fieldsFor("accordion").map((f) => f.key), ["selected"]);
});

test("a section has a body text that is edited, added with a default and kept in the file", () => {
  assert.equal(LISTED.accordion.body, true);
  let d = insertItem(pantry() as unknown as Design, "accordion", { frameId: "home" }).design;
  const id = d.groups.at(-1)!.items[0].id;
  assert.equal(entriesOf(locate(d, id)!.item).length, 3, "a new accordion starts with three sections");
  d = renameEntry(d, id, 0, { text: "Hello" });
  d = addEntry(d, id);
  const list = entriesOf(locate(d, id)!.item);
  assert.equal(list[0].text, "Hello");
  assert.equal(list.length, 4);
  assert.equal(list[3].label, "Section 4");
  assert.ok(validateDesign(d).ok);
});

test("a part inserted from the menu starts with entries, not an empty list", () => {
  for (const k of ["bottomNav", "navRail", "tabs", "toolbar", "select", "accordion"]) {
    const d = insertItem(pantry() as unknown as Design, k, { frameId: "home" }).design;
    const it = d.groups.at(-1)!.items[0];
    assert.equal(entriesOf(it).length, 3, k);
    assert.ok(validateDesign(d).ok, k);
  }
});
