// datePicker and timePicker are drawn (they used to be an "Unsupported" box), by our kit or by One's DateField.
import { test } from "node:test";
import assert from "node:assert/strict";
import { generate } from "../packages/screen2app/src/index.ts";
import { iconNames } from "../packages/screen2app/src/targets/one/fonts.ts";
import { defaultSize } from "../packages/screen2app/src/core/kinds.ts";
import { INSERTABLE } from "../packages/editor/src/client/kinds.ts";
import { fieldsFor } from "../packages/editor/src/client/fields.ts";
import { readFileSync } from "node:fs";
import { pantry } from "./helpers/flow.ts";

const design = (source?: "one") => {
  const d = pantry();
  const g = d.groups[0];
  g.items.push({ id: "due-date", kind: "datePicker", label: "Use by", supporting: "Pick a date", variant: "outlined", ...(source ? { source } : {}) });
  g.items.push({ id: "due-time", kind: "timePicker", label: "Remind at", supporting: null, variant: "filled", ...(source ? { source } : {}) });
  return d;
};
const gen = (d: unknown) => generate(d as never, { target: "one", pageSize: 2 });
const screens = (f: Map<string, string>) => [...f].filter(([k]) => k.startsWith("screens/")).map(([, v]) => v).join("\n");

test("a date and a time field are drawn by the kit's DateField, not as Unsupported", () => {
  const f = gen(design()).files, s = screens(f);
  assert.match(s, /<DateField [^>]*type="date"/);
  assert.match(s, /<DateField [^>]*type="time"/);
  assert.ok(!/Unsupported/.test(s) && !f.has("ui/OneDateField.tsx") && f.has("ui/DateField.tsx"));
});

test("source one draws them with One's DateField and ships only that file for it", () => {
  const f = gen(design("one")).files;
  assert.match(screens(f), /<OneDateField /);
  assert.match(f.get("ui/OneDateField.tsx")!, /UI\.DateField/);
  assert.ok(f.has("ui/DateField.tsx"), "the shared box lives in DateField.tsx");
});

test("a design without them generates no date files, and their icons are asked for only when used", () => {
  const f = gen(pantry()).files;
  assert.ok(!f.has("ui/DateField.tsx") && !f.has("ui/OneDateField.tsx"));
  const icons = (d: unknown) => iconNames(generate(d as never, { target: "one", pageSize: 2 }).model);
  assert.ok(!icons(pantry()).includes("calendar_today"));
  assert.ok(icons(design()).includes("calendar_today") && icons(design()).includes("schedule"));
});

test("the editor can insert and draw them, and edit their label, hint and style", () => {
  assert.ok(INSERTABLE.includes("datePicker") && INSERTABLE.includes("timePicker"));
  assert.match(readFileSync(new URL("../packages/editor/src/client/registry.ts", import.meta.url), "utf8"), /CircularProgress, DateField, Dialog/, "the canvas draws with the same DateField");
  assert.deepEqual(fieldsFor("datePicker").map((x) => x.key), ["label", "supporting", "variant"]);
  assert.deepEqual(defaultSize({ kind: "datePicker", label: "", icon: null }), { w: 380, h: 56 });
});

test("a date or time field inserted from the menu starts with a plain label, not the kind's name", async () => {
  const { insertItem } = await import("../packages/editor/src/ops/insert.ts");
  const d = pantry() as never;
  const frame = (d as { frames: { id: string }[] }).frames[0].id;
  const made = insertItem(d, "datePicker", { frameId: frame });
  const item = (made.design.groups.flatMap((g: { items: { id: string; label: string }[] }) => g.items) as { id: string; label: string }[]).find((i) => i.id === made.id)!;
  assert.equal(item.label, "Date");
});
