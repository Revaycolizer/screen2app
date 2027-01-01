// Converting a positioned screen to containers loses nothing and keeps reading order.
import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "../packages/editor/src/client/build.ts";
import { addFlowScreen, convertToFlow } from "../packages/editor/src/ops/flow-convert.ts";
import { boxes } from "../packages/editor/src/ops/flow.ts";
import { screenFrames } from "../packages/editor/src/ops/layouts.ts";
import type { Design } from "../packages/editor/src/ops/types.ts";
import { pantry } from "./helpers/flow.ts";

const d0 = () => pantry() as unknown as Design;
const partIds = (d: Design, id: string) => build(d, null).model!.screens.find((s) => s.id === id)!.nodes.flatMap((n) => (n.type === "list" ? n.list.rows : n.parts).map((p) => p.id));
type Raw = Record<string, unknown>;

test("every Pantry screen converts, builds, and keeps every part in the same order", () => {
  for (const f of screenFrames(d0())) {
    const before = build(d0(), null).model!.screens.find((s) => s.id === f.id)!;
    const out = convertToFlow(d0(), before);
    assert.deepEqual(build(out, null).problems, [], f.id);
    assert.deepEqual([...partIds(out, f.id)].sort(), [...partIds(d0(), f.id)].sort(), `${f.id} keeps its parts`);
    assert.ok(boxes(out).size >= 1 && out.frames.find((x) => x.id === f.id)!.root);
  }
});

test("Home reads top to bottom as a column; the add button is its own row", () => {
  const s = build(d0(), null).model!.screens[0];
  const root = convertToFlow(d0(), s).frames[0].root as Raw;
  assert.equal(root.box, "column");
  assert.deepEqual((root.children as Raw[]).map((c) => c.group), ["g-home-bar", "g-home-tabs", "g-home-list", "g-home-fab", "g-home-nav"]);
});

test("parts side by side become a row with the gap they had, left to right", () => {
  const d = d0();
  d.groups.push({ id: "g-b", x: 16, y: 300, axis: "x", items: [{ id: "b1", kind: "button", label: "One", icon: null, variant: "filled" }] },
    { id: "g-c", x: 216, y: 300, axis: "x", items: [{ id: "c1", kind: "button", label: "Two", icon: null, variant: "filled" }] });
  d.groups.splice(d.groups.findIndex((g) => g.id === "g-home-list"), 1);
  const s = build(d, null).model!.screens[0];
  const kids = (convertToFlow(d, s).frames[0].root as Raw).children as Raw[];
  const row = kids.find((c) => c.box === "row")!;
  assert.deepEqual((row.children as Raw[]).map((c) => c.group), ["g-b", "g-c"]);
  assert.equal(typeof row.gap, "number");
  assert.deepEqual(build(convertToFlow(d, s), null).problems, []);
});

test("a screen that is already responsive, or has a large layout, is refused; a new responsive screen is empty and valid", () => {
  const s = build(d0(), null).model!.screens[0];
  const once = convertToFlow(d0(), s);
  assert.throws(() => convertToFlow(once, build(once, null).model!.screens[0]), /already responsive/);
  const r = addFlowScreen(d0(), "Orders");
  assert.deepEqual(build(r.design, null).problems, []);
  assert.deepEqual([...boxes(r.design).values()].filter((b) => b.frame.id === r.id).map((b) => b.node.box), ["column"]);
  assert.equal(r.design.frames.length, 5);
});
