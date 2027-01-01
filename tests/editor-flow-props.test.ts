// Changing settings of a container or part at a size, where it shows, and the breakpoints.
import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "../packages/editor/src/client/build.ts";
import { boxes, withBoxIds } from "../packages/editor/src/ops/flow.ts";
import { locateNode } from "../packages/editor/src/ops/flow-tree.ts";
import { setBreakpoints, setKind, setNodeProp, setShow } from "../packages/editor/src/ops/flow-props.ts";
import type { Design } from "../packages/editor/src/ops/types.ts";
import { withFlow } from "./helpers/flow.ts";

type Raw = Record<string, unknown>;
const d0 = () => withBoxIds(withFlow() as unknown as Design);
const ok = (d: Design) => { assert.deepEqual(build(d, null).problems, []); return d; };
const node = (d: Design, id: string) => boxes(d).get(id)!.node;
const row = (d: Design) => [...boxes(d)].find(([, b]) => b.node.box === "row" && b.parent)![0];

test("a setting is written at the size it was set for, and removed again", () => {
  const d = d0();
  const r = row(d);
  const a = ok(setNodeProp(d, r, "phone", "gap", 12));
  assert.equal(node(a, r).gap, 12);
  const b = ok(setNodeProp(a, r, "tablet", "gap", 20));
  assert.deepEqual((node(b, r).at as Raw).tablet, { gap: 20 });
  const c = ok(setNodeProp(b, r, "tablet", "gap", undefined));
  assert.deepEqual(Object.keys((node(c, r).at ?? {}) as Raw), ["desktop"], "an empty size is dropped, the others stay");
  const e = ok(setNodeProp(setNodeProp(d, r, "desktop", "gap", undefined), r, "phone", "gap", undefined));
  assert.equal(node(e, r).gap, undefined);
  assert.equal(node(e, r).at, undefined, "no empty `at` is left behind");
});

test("direction is for tablet and desktop; a kind change is the phone direction; a part has width and height only", () => {
  const d = d0();
  const r = row(d);
  assert.throws(() => setNodeProp(d, r, "phone", "dir", "column"), /"dir" is set from tablet or desktop/);
  assert.deepEqual((node(ok(setNodeProp(d, r, "desktop", "dir", "column")), r).at as Raw).desktop, { gap: 48, dir: "column" });
  assert.equal(node(ok(setKind(d, r, "grid")), r).box, "grid");
  assert.throws(() => setKind(d, "home-bar", "row"), /not a row, column or grid/);
  assert.throws(() => setNodeProp(d, "home-bar", "phone", "gap", 4), /not a setting of this part/);
  assert.equal(locateNode(ok(setNodeProp(d, "home-bar", "tablet", "maxWidth", 600)), "home-bar")!.node.at !== undefined, true);
  assert.throws(() => setNodeProp(d, "nope", "phone", "gap", 1), /in a tree/);
});

test("bad values are refused by the checker, not stored quietly", () => {
  const bad = setNodeProp(d0(), row(d0()), "phone", "gap", -5);
  assert.match(build(bad, null).problems.join(), /gap must be a number from 0 to 200/);
});

test("visibility: hide at a size, show again; never hidden everywhere", () => {
  const d = d0();
  const a = ok(setShow(d, "home-bar", "phone", false));
  const hidden = (x: Design) => (((node(x, "home-box1").children as Raw[])[0].show ?? null) as string[] | null);
  assert.deepEqual(hidden(a), ["tablet", "desktop"]);
  assert.deepEqual(hidden(ok(setShow(a, "home-bar", "tablet", false))), ["desktop"]);
  assert.deepEqual(hidden(setShow(setShow(a, "home-bar", "tablet", false), "home-bar", "desktop", false)), ["desktop"], "the last size cannot be hidden");
  assert.equal(hidden(setShow(a, "home-bar", "phone", true)), null);
});

test("breakpoints: kept in the file only when they are not the defaults", () => {
  const d = d0();
  assert.deepEqual(ok(setBreakpoints(d, { tablet: 700 })).breakpoints, { tablet: 700, desktop: 1024 });
  assert.equal(setBreakpoints(setBreakpoints(d, { tablet: 700 }), { tablet: 600 }).breakpoints, undefined);
  assert.throws(() => setBreakpoints(d, { tablet: 200 }), /at least 320/);
  assert.throws(() => setBreakpoints(d, { desktop: 600 }), /above tablet/);
});
