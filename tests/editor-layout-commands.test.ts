import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCommands, filterCommands, type Ctx } from "../packages/editor/src/client/commands.ts";

const ctx = (o: Partial<Ctx> = {}): Ctx => {
  const no = () => {};
  return {
    screens: [{ id: "a", name: "Home" }], selected: false, canUndo: false, canRedo: false, dirty: false, problems: 0, theme: "dark", preview: false, panel: true, tool: "select",
    hasLarge: false, layout: "phone", flowed: false, size: "phone", tree: "none", convertible: false,
    go: { save: no, undo: no, redo: no, duplicate: no, remove: no, insert: no, ask: no, aiSettings: no, newScreen: no, addLarge: no, removeLarge: no, layout: no, size: no, newFlowScreen: no, convert: no, wrap: no, ungroup: no, reorder: no, exportDesign: no, fit: no, zoom: no, zoomBy: no, togglePanel: no, togglePreview: no, flipTheme: no, showProblems: no, tool: no, goto: no },
    ...o,
  };
};
const titles = (c: Ctx) => buildCommands(c).map((k) => k.title);

test("commands: the layout commands offer only what can happen now", () => {
  const none = titles(ctx());
  assert.ok(none.includes("Add a large layout (copy of the phone layout)") && none.includes("Add an empty large layout"));
  assert.ok(!none.some((t) => /Edit the (large|phone) layout|Remove the large/.test(t)));
  const phone = titles(ctx({ hasLarge: true, layout: "phone" }));
  assert.ok(phone.includes("Edit the large layout") && phone.includes("Remove the large layout") && !phone.includes("Edit the phone layout") && !phone.includes("Add an empty large layout"));
  const large = titles(ctx({ hasLarge: true, layout: "large" }));
  assert.ok(large.includes("Edit the phone layout") && !large.includes("Edit the large layout"));
  assert.deepEqual(filterCommands(buildCommands(ctx({ hasLarge: true })), "remove large").map((k) => k.id), ["rm-large"]);
});

test("commands: add large layout runs with copy true or false", () => {
  const seen: boolean[] = [];
  const c = ctx();
  c.go.addLarge = (copy) => void seen.push(copy);
  const all = buildCommands(c);
  all.find((k) => k.id === "large")!.run();
  all.find((k) => k.id === "large-empty")!.run();
  assert.deepEqual(seen, [true, false]);
});
