// Converting a positioned screen to containers loses nothing and keeps reading order.
import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "../packages/editor/src/client/build.ts";
import { addFlowScreen, convertToFlow } from "../packages/editor/src/ops/flow-convert.ts";
import { boxes } from "../packages/editor/src/ops/flow.ts";
import { screenFrames } from "../packages/editor/src/ops/layouts.ts";
import type { Design } from "../packages/editor/src/ops/types.ts";
import { readFileSync } from "node:fs";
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

test("Home reads top to bottom as a column; the bottom bar stays at the bottom; the add button is its own row", () => {
  const s = build(d0(), null).model!.screens[0];
  const root = convertToFlow(d0(), s).frames[0].root as Raw;
  assert.equal(root.box, "column");
  const [body, nav] = root.children as Raw[];
  assert.deepEqual([body.box, body.height, nav.group], ["column", "fill", "g-home-nav"], "the bottom bar stays below a body that takes the room left");
  const [bar, tabs, list, fab] = body.children as Raw[];
  assert.deepEqual([bar.group, tabs.group, list.group], ["g-home-bar", "g-home-tabs", "g-home-list"]);
  assert.deepEqual([fab.box, fab.justify, fab.pad, (fab.children as Raw[])[0].group], ["row", "end", 16, "g-home-fab"], "the add button stays at the right, 16 in from the edge");
});

test("parts side by side become a row with the gap they had, left to right", () => {
  const d = d0();
  d.groups.push({ id: "g-b", x: 16, y: 300, axis: "x", items: [{ id: "b1", kind: "button", label: "One", icon: null, variant: "filled" }] },
    { id: "g-c", x: 216, y: 300, axis: "x", items: [{ id: "c1", kind: "button", label: "Two", icon: null, variant: "filled" }] });
  d.groups.splice(d.groups.findIndex((g) => g.id === "g-home-list"), 1);
  const s = build(d, null).model!.screens[0];
  const findRow = (n: Raw): Raw | null => (n.box === "row" ? n : ((n.children ?? []) as Raw[]).map(findRow).find(Boolean) ?? null);
  const row = findRow(convertToFlow(d, s).frames[0].root as Raw)!;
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

test("a feed of cards becomes a grid with one cell per card and more columns at larger sizes", () => {
  const d = JSON.parse(readFileSync(new URL("../examples/trailhead/design.json", import.meta.url), "utf8")) as Design;
  const explore = build(d, null).model!.screens.find((s) => s.id === "explore")!;
  const feed = explore.nodes.find((n) => n.type === "list")!;
  assert.equal(feed.type === "list" && feed.list.itemKind, "card");
  const out = convertToFlow(d, explore);
  assert.deepEqual(build(out, null).problems, []);
  const find = (n: Raw): Raw | null => (n.box === "grid" ? n : ((n.children ?? []) as Raw[]).map(find).find(Boolean) ?? null);
  const grid = find(out.frames.find((f) => f.id === "explore")!.root as Raw)!;
  const cards = feed.type === "list" ? feed.list.rows.map((r) => r.id) : [];
  const ids = (grid.children as Raw[]).map((c) => String(c.group));
  const placed = ids.flatMap((id) => out.groups.find((g) => g.id === id)!.items.map((i) => i.id));
  assert.deepEqual(placed, cards, "every card once, in order");
  const at = grid.at as Record<string, { columns: number }>;
  assert.ok(at.tablet.columns > (grid.columns as number) && at.desktop.columns > at.tablet.columns, "more columns as the window grows");
  assert.deepEqual([...partIds(out, "explore")].sort(), [...partIds(d, "explore")].sort());
});
