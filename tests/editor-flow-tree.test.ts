// Moving things in a container tree: every result is a design that still builds.
import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "../packages/editor/src/client/build.ts";
import { boxes, withBoxIds } from "../packages/editor/src/ops/flow.ts";
import { locateNode, moveNode, reorder, ungroup, wrap } from "../packages/editor/src/ops/flow-tree.ts";
import type { Design } from "../packages/editor/src/ops/types.ts";
import { withFlow } from "./helpers/flow.ts";

type Raw = Record<string, unknown>;
const d0 = () => withBoxIds(withFlow() as unknown as Design);
const ok = (d: Design) => { const b = build(d, null); assert.deepEqual(b.problems, []); return b.model!.screens.find((s) => s.id === "home")!; };
const root = (d: Design) => boxes(d).get("home-box1")!.node;
const order = (n: Raw): string[] => ((n.children ?? []) as Raw[]).map((c) => String(c.group ?? c.part ?? c.id));
const row = (d: Design) => [...boxes(d)].find(([, b]) => b.node.box === "row" && b.parent)![0];

test("find the place of a container or a part", () => {
  const d = d0();
  assert.equal(locateNode(d, "home-box1")!.parent, null);
  assert.equal(locateNode(d, "home-bar")!.node.group, "g-home-bar");
  assert.equal(locateNode(d, "home-bar")!.parent, root(d));
  assert.equal(locateNode(d, "nope"), null);
});

test("reorder: one step, clamped at the ends", () => {
  const d = d0();
  assert.deepEqual(order(root(reorder(d, "home-bar", 1))).slice(0, 2), [order(root(d))[1], "g-home-bar"]);
  assert.deepEqual(order(root(reorder(d, "home-bar", -1))), order(root(d)));
  ok(reorder(d, "nav-0", -1));
});

test("move before, after and inside; never into itself or beside the top container", () => {
  const d = d0();
  const r = row(d);
  const a = moveNode(d, "home-bar", "nav-0", "after");
  assert.equal(order(root(a)).at(-1), "g-home-bar");
  const b = moveNode(d, "nav-0", r, "inside");
  assert.equal(order(boxes(b).get(r)!.node).at(-1), "g-home-nav");
  const c = moveNode(d, "nav-0", "home-bar", "before");
  assert.equal(order(root(c))[0], "g-home-nav");
  [a, b, c].forEach(ok);
  assert.throws(() => moveNode(d, r, r, "inside"), /inside itself/);
  assert.throws(() => moveNode(d, "home-box1", "home-bar", "after"), /top container cannot be moved/);
  assert.throws(() => moveNode(d, "home-bar", "home-box1", "before"), /beside the top container/);
  assert.throws(() => moveNode(d, "home-bar", "home-tabs", "inside"), /only a container holds parts/);
});

test("a free layout accepts groups only", () => {
  const d = withBoxIds(withFlow((_x, r) => { (r.children as unknown[]).push({ box: "free", w: 400, h: 200, children: [] }); }) as unknown as Design);
  const free = [...boxes(d)].find(([, b]) => b.node.box === "free")![0];
  assert.ok(ok(moveNode(d, "home-bar", free, "inside")));
  const part = withBoxIds(withFlow((_x, r) => { (r.children as unknown[]).push({ box: "free", w: 400, h: 200, children: [] }, { part: "nav-0" }); (r.children as unknown[]).splice(3, 1); }) as unknown as Design);
  const f2 = [...boxes(part)].find(([, b]) => b.node.box === "free")![0];
  assert.throws(() => moveNode(part, "nav-0", f2, "inside"), /groups only/);
  assert.throws(() => wrap(moveNode(d, "home-bar", free, "inside"), "home-bar", "row"), /groups only/);
});

test("wrap puts a row, column or grid around a part, a container or the top container", () => {
  const d = d0();
  const w = wrap(d, "home-tabs", "grid");
  const g = boxes(w.design).get(w.id)!;
  assert.deepEqual([g.node.box, order(g.node)], ["grid", ["g-home-tabs"]]);
  ok(w.design);
  const top = wrap(d, "home-box1", "row");
  assert.equal(top.design.frames.find((f) => f.id === "home")!.root, boxes(top.design).get(top.id)!.node);
  assert.equal(order(boxes(top.design).get(top.id)!.node)[0], "home-box1");
  ok(top.design);
  assert.equal(new Set([...boxes(top.design).keys()]).size, boxes(top.design).size);
});

test("ungroup lifts the contents out in place; the top container stays", () => {
  const d = d0();
  const r = row(d);
  const inside = order(boxes(d).get(r)!.node);
  const u = ungroup(d, r);
  assert.ok(!boxes(u).has(r));
  const parent = boxes(d).get(r)!.parent!;
  assert.deepEqual(order(boxes(u).get(String(parent.id))!.node).filter((x) => inside.includes(x)), inside);
  ok(u);
  assert.throws(() => ungroup(d, "home-box1"), /top container stays/);
  assert.throws(() => ungroup(d, "home-bar"), /no container/);
});
