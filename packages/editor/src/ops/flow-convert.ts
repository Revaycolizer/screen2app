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
  const next = clone(d);
  const frame = next.frames.find((f) => f.id === s.id)!;
  const rows = rowsOf(s.nodes);
  // a feed of cards becomes a grid of them, one cell each, with more columns at larger sizes
  const groupOf = (partId: string) => next.groups.find((g) => g.items.some((i) => i.id === partId))!.id;
  const leaf = (n: Node): Raw => {
    if (n.type !== "list" || n.list.itemKind !== "card") return { group: n.id };
    const c = Math.max(1, n.list.columns);
    return { box: "grid", gap: 12, columns: c, at: { tablet: { columns: Math.min(4, c + 1) }, desktop: { columns: Math.min(4, c + 2) } }, children: n.list.rows.map((r) => ({ group: groupOf(r.id) })) };
  };
  // a part alone on its row keeps where it sat across the screen: to the right, centred, or in from the left edge
  const placed = (n: Node): Raw => {
    const raw = leaf(n);
    const left = Math.max(0, Math.round(n.box.x)), right = Math.max(0, Math.round(s.w - n.box.x - n.box.w));
    if (n.type === "list" || (left <= 2 && right <= 2)) return raw;
    const wide = n.box.w >= s.w * 0.7, edge = (v: number) => Math.min(200, v);
    if (Math.abs(left - right) <= 12) return { box: "row", ...(wide ? {} : { justify: "center" }), pad: edge(Math.round((left + right) / 2)), children: [wide ? { ...raw, width: "fill" } : raw] };
    return right < left ? { box: "row", justify: "end", pad: edge(right), children: [raw] } : { box: "row", pad: edge(left), children: [wide ? { ...raw, width: "fill" } : raw] };
  };
  const children: Raw[] = rows.map((r) => (r.length === 1 ? placed(r[0]) : { box: "row", gap: gapOf(gaps(r.map((n) => n.box), "x"), 8), children: r.map(leaf) }));
  const lead = rows.map((r) => ({ y: Math.min(...r.map((n) => n.box.y)), h: Math.max(...r.map((n) => n.box.y + n.box.h)) - Math.min(...r.map((n) => n.box.y)), x: 0, w: 0 }));
  const gap = gapOf(gaps(lead, "y"), 8);
  // a bottom bar stays at the bottom of the window: what is above it is one column that takes the room left
  const last = rows.at(-1);
  const bar = last?.length === 1 && last[0].type === "group" && last[0].parts.length === 1 && last[0].parts[0].kind === "bottomNav";
  frame.root = bar && children.length > 1
    ? { box: "column", gap, children: [{ box: "column", gap, height: "fill", children: children.slice(0, -1) }, children.at(-1)!] }
    : { box: "column", gap, children };
  return withBoxIds(next);
}

/** a new screen with an empty column, ready for parts */
export function addFlowScreen(d: Design, name: string, pitch?: number): { design: Design; id: string } {
  const r = addScreen(d, name, pitch);
  const next = clone(r.design);
  next.frames.find((f) => f.id === r.id)!.root = { box: "column", children: [] };
  return { design: withBoxIds(next), id: r.id };
}
