// The editor's operations on a screen of containers: ids, where parts go, what a delete leaves behind.
import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "../packages/editor/src/client/build.ts";
import { boxes, isFlowed, prune, withBoxIds } from "../packages/editor/src/ops/flow.ts";
import { deleteBox, insertFlowed, parentBox, placeCopy } from "../packages/editor/src/ops/flow-edit.ts";
import { deleteItem, duplicateItem } from "../packages/editor/src/ops/edit.ts";
import { allIds } from "../packages/editor/src/ops/find.ts";
import type { Design } from "../packages/editor/src/ops/types.ts";
import { withFlow } from "./helpers/flow.ts";

const flowed = () => withBoxIds(withFlow() as unknown as Design);
const ok = (d: Design) => { const b = build(d, null); assert.deepEqual(b.problems, []); return b.model!; };
const homeNodes = (d: Design) => ok(d).screens.find((s) => s.id === "home")!.nodes.map((n) => n.id);

test("every container gets an id in the file, once, and the ids do not move", () => {
  const d = flowed();
  const ids = [...boxes(d).keys()];
  assert.deepEqual(ids, ["home-box1", "home-box2", "home-box3"].filter((i) => ids.includes(i)));
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(withBoxIds(d), d, "writing ids again changes nothing");
  assert.ok(ids.every((i) => allIds(d).has(i)), "a new part cannot take a container's id");
  const taken = withFlow((x) => { x.groups[0].id = "home-box1"; });
  assert.ok([...boxes(withBoxIds(taken as unknown as Design)).keys()].every((i) => i !== "home-box1"));
  assert.ok(isFlowed(d.frames.find((f) => f.id === "home")) && !isFlowed(d.frames.find((f) => f.id === "add")));
});

test("a new part goes at the end of the chosen container, or of the screen's top one; the design stays valid", () => {
  const d = flowed();
  const row = [...boxes(d)].find(([, b]) => b.node.box === "row")![0];
  const a = insertFlowed(d, "button", "home", row);
  assert.deepEqual((boxes(a.design).get(row)!.node.children as { group: string }[]).at(-1)!.group, a.design.groups.at(-1)!.id);
  assert.ok(homeNodes(a.design).includes(a.design.groups.at(-1)!.id));
  const b = insertFlowed(d, "switch", "home", null);
  const top = boxes(b.design).get("home-box1")!.node;
  assert.deepEqual((top.children as { group: string }[]).at(-1)!.group, b.design.groups.at(-1)!.id);
  assert.equal(homeNodes(b.design).length, homeNodes(d).length + 1);
});

test("delete a part: the places that named it go, nothing else", () => {
  const d = flowed();
  const gone = prune(deleteItem(d, "home-fab"));
  assert.ok(!JSON.stringify(gone.frames.find((f) => f.id === "home")!.root).includes("g-home-fab"));
  assert.equal(homeNodes(gone).length, homeNodes(d).length - 1);
  assert.ok(homeNodes(gone).includes("g-home-nav"));
});

test("delete a container: it and its parts go; the top container stays", () => {
  const d = flowed();
  const row = [...boxes(d)].find(([, b]) => b.node.box === "row" && b.parent)![0];
  const next = deleteBox(d, row);
  assert.ok(!boxes(next).has(row));
  assert.ok(!next.groups.some((g) => g.id === "g-home-fab"));
  assert.deepEqual(ok(next).screens[0].nodes.map((n) => n.id).includes("g-home-fab"), false);
  assert.throws(() => deleteBox(d, "home-box1"), /top container cannot be deleted/);
  assert.throws(() => deleteBox(d, "nope"), /no container/);
});

test("a part placed by its own id: a copy is placed right after it; its container is found", () => {
  const d = withBoxIds(withFlow((_x, r) => { (r.children as unknown[])[3] = { part: "nav-0" }; }) as unknown as Design);
  const dup = duplicateItem(d, "nav-0");
  const placed = placeCopy(dup.design, "nav-0", dup.id);
  const kids = (boxes(placed).get("home-box1")!.node.children as { part?: string }[]).map((c) => c.part);
  assert.deepEqual(kids.slice(-2), ["nav-0", dup.id]);
  assert.equal(parentBox(placed, "nav-0"), "home-box1");
  assert.equal(parentBox(flowed(), "home-tabs"), [...boxes(flowed())].find(([, b]) => (b.node.children as { group?: string }[]).some((c) => c.group === "g-home-tabs"))![0]);
  assert.equal(parentBox(flowed(), "nope"), null);
});
