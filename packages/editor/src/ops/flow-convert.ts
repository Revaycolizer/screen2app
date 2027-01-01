// Starting a responsive screen: turn a positioned screen into containers, or add an empty one.
import type { Node, Screen } from "../../../screen2app/src/core/model.ts";
import { clone } from "./find.ts";
import { withBoxIds, type Raw } from "./flow.ts";
import { addScreen } from "./screens.ts";
import type { Design } from "./types.ts";

type Box = Node["box"];
const median = (xs: number[]) => (xs.length ? [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] : 0);
const gapOf = (xs: number[], dflt: number) => Math.max(0, Math.min(48, Math.round(xs.length ? median(xs) : dflt)));

/** parts whose centres lie within one band of the screen are one row */
function rowsOf(nodes: Node[]): Node[][] {
  const rows: Node[][] = [];
  const band = (r: Node[]): [number, number] => [Math.min(...r.map((n) => n.box.y)), Math.max(...r.map((n) => n.box.y + n.box.h))];
  for (const n of [...nodes].sort((a, b) => a.box.y - b.box.y || a.box.x - b.box.x)) {
    const row = rows.at(-1);
    const cy = n.box.y + n.box.h / 2;
    if (row && cy < band(row)[1] && cy > band(row)[0]) row.push(n);
    else rows.push([n]);
  }
  return rows.map((r) => r.sort((a, b) => a.box.x - b.box.x));
}

const gaps = (boxes: Box[], axis: "x" | "y") => boxes.slice(1).map((b, i) => (axis === "x" ? b.x - (boxes[i].x + boxes[i].w) : b.y - (boxes[i].y + boxes[i].h)));

/** a screen laid out by position becomes a column of rows, in reading order, with the gaps it had; nothing is lost */
export function convertToFlow(d: Design, s: Screen): Design {
  if (s.flow || s.large) throw new Error("this screen is already responsive or has a large layout");
  if (s.nodes.some((n) => n.type === "list" && n.list.itemKind === "card")) throw new Error("a feed of cards is not converted yet");
  const next = clone(d);
  const frame = next.frames.find((f) => f.id === s.id)!;
  const rows = rowsOf(s.nodes);
  const leaf = (n: Node): Raw => ({ group: n.id });
  const children: Raw[] = rows.map((r) => (r.length === 1 ? leaf(r[0]) : { box: "row", gap: gapOf(gaps(r.map((n) => n.box), "x"), 8), children: r.map(leaf) }));
  const lead = rows.map((r) => ({ y: Math.min(...r.map((n) => n.box.y)), h: Math.max(...r.map((n) => n.box.y + n.box.h)) - Math.min(...r.map((n) => n.box.y)), x: 0, w: 0 }));
  frame.root = { box: "column", gap: gapOf(gaps(lead, "y"), 8), children };
  return withBoxIds(next);
}

/** a new screen with an empty column, ready for parts */
export function addFlowScreen(d: Design, name: string, pitch?: number): { design: Design; id: string } {
  const r = addScreen(d, name, pitch);
  const next = clone(r.design);
  next.frames.find((f) => f.id === r.id)!.root = { box: "column", children: [] };
  return { design: withBoxIds(next), id: r.id };
}
