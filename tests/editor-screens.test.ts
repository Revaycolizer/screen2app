import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { addScreen, removeScreen, setScreen } from "../packages/editor/src/ops/screens.ts";
import { build } from "../packages/editor/src/client/build.ts";
import { ownedIds } from "../packages/editor/src/client/owned.ts";
import { buildCommands, filterCommands, type Ctx } from "../packages/editor/src/client/commands.ts";
import type { Design } from "../packages/editor/src/ops/types.ts";

const pantry = (): Design => JSON.parse(readFileSync(new URL("../examples/pantry/design.json", import.meta.url), "utf8"));
const model = (d: Design) => {
  const b = build(d, null);
  assert.deepEqual(b.problems, []);
  return b.model!;
};

test("add screen: lands right of the last one, with a unique id, and the design still builds", () => {
  const d = pantry();
  const a = addScreen(d, "Screen 5", 492);
  const last = d.frames[d.frames.length - 1];
  assert.equal(a.design.frames.length, d.frames.length + 1);
  assert.deepEqual([a.design.frames.at(-1)!.x, a.design.frames.at(-1)!.y], [last.x + 492, last.y]);
  const b = addScreen(a.design, "Screen 5", 492);
  assert.notEqual(b.id, a.id);
  assert.equal(model(b.design).screens.length, d.frames.length + 2);
  assert.equal(d.frames.length, 4, "the input is not changed");
});

test("rename a screen and its note", () => {
  const d = setScreen(pantry(), "detail", { name: "Product", note: "One product" });
  const f = d.frames.find((x) => x.id === "detail")!;
  assert.deepEqual([f.name, f.note], ["Product", "One product"]);
  assert.throws(() => setScreen(pantry(), "nope", { name: "x" }), /no screen/);
});

test("remove a screen: its parts go, nothing else, and no tap points at it afterwards", () => {
  const d = pantry();
  const m = model(d);
  const target = m.screens.find((s) => s.id === "detail")!;
  const owned = ownedIds(target);
  assert.ok(owned.size > 3);
  const next = removeScreen(d, "detail", owned);
  assert.equal(next.frames.some((f) => f.id === "detail"), false);
  const left = new Set(next.groups.flatMap((g) => g.items.map((i) => i.id)));
  for (const id of owned) assert.equal(left.has(id), false, id);
  const m2 = model(next);
  assert.equal(m2.screens.length, 3);
  assert.deepEqual(m2.screens.map((s) => s.id), ["home", "add", "settings"]);
  assert.equal(JSON.stringify(next).includes('"to":"detail"'), false);
  assert.ok(JSON.stringify(d).includes('"to":"detail"'), "the example does link to it, so this test means something");
});

test("remove a screen: the last one cannot be removed", () => {
  const d = pantry();
  d.frames = [d.frames[0]];
  assert.throws(() => removeScreen(d, "home", new Set()), /at least one screen/);
});

const ctx = (over: Partial<Ctx> = {}): Ctx => {
  const no = () => {};
  return {
    screens: [{ id: "a", name: "Home" }, { id: "b", name: "Settings" }], selected: false, canUndo: false, canRedo: false, dirty: false, problems: 0,
    theme: "dark", preview: false, panel: true, tool: "select", hasLarge: false, layout: "phone", flowed: false, size: "phone", tree: "none", convertible: false,
    go: { save: no, undo: no, redo: no, duplicate: no, remove: no, insert: no, ask: no, aiSettings: no, newScreen: no, addLarge: no, removeLarge: no, layout: no, size: no, newFlowScreen: no, convert: no, wrap: no, ungroup: no, reorder: no, exportDesign: no, fit: no, zoom: no, zoomBy: no, togglePanel: no, togglePreview: no, flipTheme: no, showProblems: no, tool: no, goto: no },
    ...over,
  };
};
const titles = (c: Ctx) => buildCommands(c).map((k) => k.title);

test("commands: only what can run now is offered", () => {
  const idle = titles(ctx());
  assert.ok(!idle.includes("Undo") && !idle.includes("Save") && !idle.some((t) => t.startsWith("Duplicate")));
  assert.ok(idle.includes("New screen") && idle.includes("Switch to the light theme"));
  assert.ok(idle.includes("Ask AI to change the design…") && idle.includes("AI provider, key and model…"));
  const busy = titles(ctx({ canUndo: true, dirty: true, selected: true }));
  for (const t of ["Undo", "Save", "Duplicate the selected part", "Delete the selected part"]) assert.ok(busy.includes(t), t);
  assert.ok(!titles(ctx({ problems: 2 })).some((t) => t.startsWith("Export")));
  assert.ok(titles(ctx({ problems: 2 })).includes("Show 2 problems"));
});

test("commands: one 'Go to' per screen, running it calls goto with the id", () => {
  const seen: string[] = [];
  const c = ctx();
  c.go.goto = (id) => void seen.push(id);
  const gos = filterCommands(buildCommands(c), "go to");
  assert.deepEqual(gos.map((k) => k.title), ["Go to Home", "Go to Settings"]);
  gos[1].run();
  assert.deepEqual(seen, ["b"]);
});

test("commands: every typed word must match; no match is empty", () => {
  const all = buildCommands(ctx());
  assert.deepEqual(filterCommands(all, "new screen").map((k) => k.id), ["screen", "screen-flow"]);
  assert.deepEqual(filterCommands(all, "new responsive").map((k) => k.id), ["screen-flow"]);
  assert.ok(filterCommands(all, "light").some((k) => k.id === "theme"));
  assert.deepEqual(filterCommands(all, "zzz"), []);
  assert.equal(filterCommands(all, "").length, all.length);
});
