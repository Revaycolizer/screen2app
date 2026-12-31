// Group helpers shared by parse.ts and the container builder.
import { defaultSize, INPUT_KINDS } from "./kinds.ts";
import type { Box, Layout, Node, Part, Screen } from "./model.ts";

const GAP = 3; // Canvas connected-run spacing (lib/tokens.ts GAP)

type RawGroup = { id: string; x: number; y: number; axis: string };

/** the rectangle a group takes on the canvas: its parts in a run along its axis */
export function groupBox(g: RawGroup, parts: Part[]): Box {
  const sizes = parts.map(defaultSize);
  const along = g.axis === "y" ? "h" : "w";
  const across = g.axis === "y" ? "w" : "h";
  const main = sizes.reduce((s, z) => s + z[along], 0) + GAP * (sizes.length - 1);
  const cross = Math.max(...sizes.map((z) => z[across]));
  return g.axis === "y" ? { x: g.x, y: g.y, w: cross, h: main } : { x: g.x, y: g.y, w: main, h: cross };
}

/** a form when the nodes hold inputs; `submit` is the part that sends them */
export function formOf(nodes: Node[]): Screen["form"] {
  const parts = nodes.flatMap((n) => (n.type === "group" ? n.parts : []));
  if (!parts.some((p) => INPUT_KINDS.includes(p.kind))) return null;
  const submit = parts.find((p) => p.kind === "button" && p.action && p.variant === "filled") ?? parts.find((p) => p.kind === "button" && p.action);
  return { submit: submit?.id ?? null };
}

/** the server checks a form by the Phone layout's ids, so a Large layout may not hold x-validate fields (yet) */
export function noValidation(l: Layout, screenId: string): Layout {
  const bad = l.nodes.flatMap((n) => (n.type === "group" ? n.parts : [])).find((p) => p.validate);
  if (bad) throw new Error(`invalid design:\n  - x-validate on ${bad.id}: the large layout of screen "${screenId}" cannot hold validated fields yet`);
  return l;
}
