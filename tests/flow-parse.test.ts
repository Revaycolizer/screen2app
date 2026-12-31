// Containers (frame.root): the model of a screen built from rows, columns and grids.
import { test } from "node:test";
import assert from "node:assert/strict";
import { generate } from "../packages/screen2app/src/index.ts";
import { parseDesign } from "../packages/screen2app/src/core/parse.ts";
import type { Flow } from "../packages/screen2app/src/core/flow-model.ts";
import { pantry, withFlow } from "./helpers/flow.ts";

const home = (d: unknown) => parseDesign(d).screens.find((s) => s.id === "home")!;
const kids = (f: Flow | undefined) => (f && f.type !== "leaf" ? f.children : []);

test("a design without containers has no flow anywhere", () => {
  assert.ok(parseDesign(pantry()).screens.every((s) => s.flow === undefined));
});

test("Home from containers: one tree, the default breakpoints, the other screens untouched", () => {
  const base = parseDesign(pantry());
  const m = parseDesign(withFlow());
  const flow = home(withFlow()).flow!;
  assert.deepEqual(flow.breakpoints, { tablet: 600, desktop: 1024 });
  assert.equal(flow.root.type === "box" && flow.root.kind, "column");
  assert.equal(kids(flow.root).length, 4);
  assert.deepEqual(m.screens.slice(1), base.screens.slice(1));
});

test("nodes are the tree's groups in order, each once; the list run becomes a generated list", () => {
  const s = home(withFlow());
  assert.deepEqual(s.nodes.map((n) => [n.id, n.type]), [["g-home-bar", "group"], ["g-home-tabs", "group"], ["g-home-list", "list"], ["g-home-fab", "group"], ["g-home-nav", "group"]]);
  assert.deepEqual(parseDesign(withFlow()).lists.map((l) => l.id), parseDesign(pantry()).lists.map((l) => l.id));
});

test("per-size settings and visibility are kept as written", () => {
  const row = kids(home(withFlow()).flow!.root)[2];
  assert.ok(row.type === "box" && row.kind === "row");
  assert.deepEqual([row.props.gap, row.at.desktop?.gap, row.at.tablet], [24, 48, undefined]);
  const [list, fab] = row.children;
  assert.ok(list.type === "leaf" && fab.type === "leaf");
  assert.deepEqual([list.props.width, fab.show], ["fill", ["phone", "tablet"]]);
  assert.equal(kids(home(withFlow()).flow!.root)[3].show?.join(), "phone");
});

test("a part by id is its own node; breakpoints can be set", () => {
  const d = withFlow((x, root) => { x.breakpoints = { tablet: 700, desktop: 1200 }; (root.children as unknown[])[3] = { part: "nav-0" }; });
  const s = home(d);
  assert.deepEqual(s.flow!.breakpoints, { tablet: 700, desktop: 1200 });
  const nav = s.nodes.at(-1)!;
  assert.deepEqual([nav.id, nav.type === "group" && nav.parts.map((p) => p.kind)], ["nav-0", ["bottomNav"]]);
});

test("a free container keeps today's absolute layout: groups placed by their own x and y", () => {
  const d = pantry();
  const ids = ["g-home-bar", "g-home-tabs", "g-home-list", "g-home-fab", "g-home-nav"];
  d.frames[0].root = { box: "free", w: 412, h: 892, children: ids.map((group) => ({ group })) };
  const free = parseDesign(d).screens[0].flow!.root;
  assert.ok(free.type === "free" && free.w === 412 && free.children.length === 5);
  const nav = free.children.at(-1)!;
  assert.ok(nav.type === "leaf" && nav.node.box.y === 788 && nav.node.box.x === 0);
  assert.deepEqual(parseDesign(d).screens[0].nodes.map((n) => n.id), parseDesign(pantry()).screens[0].nodes.map((n) => n.id));
});

test("groups used by a tree are not also placed by position", () => {
  const d = withFlow((_x, root) => { root.children = (root.children as unknown[]).slice(0, 2); });
  assert.deepEqual(home(d).nodes.map((n) => n.id), ["g-home-bar", "g-home-tabs"]);
});

test("until the export exists the generator refuses a tree instead of drawing it wrongly", () => {
  assert.throws(() => generate(withFlow(), { target: "one" }), /screen "home" is built from containers \(root\), which the One target cannot generate yet/);
  assert.doesNotThrow(() => generate(pantry(), { target: "one" }));
});
