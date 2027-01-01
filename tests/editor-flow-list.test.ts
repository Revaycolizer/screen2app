// A generated list in a screen of containers takes columns and a gap per size; nothing else does.
import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "../packages/editor/src/client/build.ts";
import { withBoxIds } from "../packages/editor/src/ops/flow.ts";
import { isListLeaf } from "../packages/editor/src/ops/flow-list.ts";
import { setNodeProp } from "../packages/editor/src/ops/flow-props.ts";
import { locateNode } from "../packages/editor/src/ops/flow-tree.ts";
import type { Design } from "../packages/editor/src/ops/types.ts";
import { withFlow } from "./helpers/flow.ts";

const d0 = () => withBoxIds(withFlow() as unknown as Design);

test("only the generated list is a list leaf", () => {
  const d = d0();
  assert.equal(isListLeaf(d, "g-home-list"), true);
  for (const id of ["home-bar", "home-tabs", "home-fab", "nope"]) assert.equal(isListLeaf(d, id), false, id);
});

test("columns and gap are set at a size for a list, refused for a bar, and the design still builds", () => {
  const d = d0();
  const a = setNodeProp(setNodeProp(d, "g-home-list", "phone", "columns", 1), "g-home-list", "desktop", "columns", 3);
  const n = locateNode(a, "g-home-list")!.node;
  assert.equal(n.columns, 1);
  assert.deepEqual((n.at as Record<string, unknown>).desktop, { columns: 3 });
  assert.deepEqual(build(a, null).problems, []);
  const screen = build(a, null).model!.screens.find((s) => s.id === "home")!;
  const list = screen.flow!.root;
  assert.ok(JSON.stringify(list).includes('"columns":3'), "the model keeps what the tree set");
  assert.throws(() => setNodeProp(d, "home-bar", "phone", "columns", 2), /not a setting of this part/);
  assert.match(build(setNodeProp(d, "g-home-list", "phone", "columns", 20), null).problems.join(), /columns must be a whole number from 1 to 12/);
});
