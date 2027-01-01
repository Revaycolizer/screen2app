// Converting a screen keeps where a part that is alone on its row sat across the screen.
import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "../packages/editor/src/client/build.ts";
import { convertToFlow } from "../packages/editor/src/ops/flow-convert.ts";
import type { Design } from "../packages/editor/src/ops/types.ts";
import { pantry } from "./helpers/flow.ts";

type Raw = Record<string, unknown>;
/** the box that holds the add button once Pantry's Home has the button at `x`, `w` wide, is converted */
function holder(x: number, w: number): Raw {
  const d = pantry() as unknown as Design;
  const g = d.groups.find((q) => q.id === "g-home-fab")!;
  g.x = x;
  Object.assign(g.items[0], { kind: "button", label: "Add", icon: null, variant: "filled", size: w });
  const out = convertToFlow(d, build(d, null).model!.screens[0]);
  const up = (n: Raw): Raw | null => ((n.children ?? []) as Raw[]).some((c) => c.group === "g-home-fab") ? n : ((n.children ?? []) as Raw[]).map(up).find(Boolean) ?? null;
  return up(out.frames[0].root as Raw)!;
}
const kid = (b: Raw) => (b.children as Raw[]).find((c) => c.group === "g-home-fab")!;

test("at the right: a row that pushes it to the end, with the margin it had", () => {
  const b = holder(340, 56);
  assert.deepEqual([b.box, b.justify, b.pad], ["row", "end", 16]);
});

test("in from the left: a row with that margin; centred: a row that centres it", () => {
  const left = holder(16, 56);
  assert.deepEqual([left.box, left.justify, left.pad], ["row", undefined, 16]);
  const mid = holder(178, 56);
  assert.deepEqual([mid.box, mid.justify], ["row", "center"]);
});

test("wide with margins fills what is between them; flush with both edges needs no wrapper", () => {
  const wide = holder(16, 380);
  assert.deepEqual([wide.box, wide.pad, kid(wide).width], ["row", 16, "fill"]);
  const flush = holder(0, 412);
  assert.equal(kid(flush).width, undefined);
  assert.notEqual(flush.box === "row" && flush.pad !== undefined, true, "not wrapped in a padded row");
});

test("every converted screen still builds with these wrappers", () => {
  for (const [x, w] of [[340, 56], [16, 56], [178, 56], [16, 380], [0, 412]]) {
    const d = pantry() as unknown as Design;
    const g = d.groups.find((q) => q.id === "g-home-fab")!;
    g.x = x; Object.assign(g.items[0], { kind: "button", label: "Add", icon: null, variant: "filled", size: w });
    assert.deepEqual(build(convertToFlow(d, build(d, null).model!.screens[0]), null).problems, [], `${x},${w}`);
  }
});
