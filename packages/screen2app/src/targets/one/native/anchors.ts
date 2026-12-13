// native/anchors.ts: which parts sit against the bottom of the design frame, and how far (dp).
// Pure rule, no React and no Node imports; the generated table is read when a part is placed.
import type { Box, Model, Node, Part, Screen } from "../../../core/model.ts";
import { header, lit } from "../jsx.ts";

/** nav height plus one floating button: the deepest a bar part can sit and still count */
export const bandHeight = 160;
/** any short part this close to the frame bottom counts as touching it */
export const edgeTolerance = 8;

const barKinds = new Set(["bottomNav", "bottomSheet", "snackbar", "fab", "extendedFab"]);
type Group = Extract<Node, { type: "group" }>;

const to2dp = (n: number) => Math.round(n * 100) / 100;
const inside = (a: Box, b: Box) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
const has = (g: Group, f: (p: Part) => boolean) => g.parts.some(f);

/** a bar kind inside the band */
const barRule = (g: Group, dist: number) => dist <= bandHeight && has(g, (p) => barKinds.has(p.kind));
/** a short part touching the bottom; tall or full-height parts keep their design position */
const edgeRule = (g: Group, dist: number) => dist <= edgeTolerance && g.box.h <= bandHeight;
/** a full-width sheet: a bottomSheet, or a box with curved top corners and square bottom */
const sheetRule = (g: Group, dist: number, w: number) =>
  dist <= bandHeight &&
  has(g, (p) => p.kind === "bottomSheet" || (p.kind === "box" && (p.radiusTop ?? 0) > 0 && !p.radiusBottom && g.box.w >= w - 1));

/** group id -> distance in dp from the frame bottom; empty when the screen scrolls */
export function bottomAnchors(s: Screen): Record<string, number> {
  if (s.length > s.h) return {};
  const groups = s.nodes.filter((n): n is Group => n.type === "group");
  const distOf = (g: Group) => s.h - (g.box.y + g.box.h);
  const out: Record<string, number> = {};
  const sheets: Group[] = [];
  for (const g of groups) {
    const dist = distOf(g);
    if (dist < 0) continue;
    if (sheetRule(g, dist, s.w)) sheets.push(g);
    if (barRule(g, dist) || edgeRule(g, dist) || sheets.includes(g)) out[g.id] = to2dp(dist);
  }
  for (const g of groups) {
    if (g.id in out || distOf(g) < 0) continue;
    if (sheets.some((sh) => inside(g.box, sh.box))) out[g.id] = to2dp(distOf(g));
  }
  return out;
}

/** entries packed onto lines of about `width` characters; never more than `maxLines` lines, however many entries */
export function packRows(entries: string[], maxLines = 80, width = 96): string[] {
  const rows: string[] = [];
  let line = "";
  for (const e of entries) {
    if (line && line.length + e.length + 1 > width) { rows.push(line); line = ""; }
    line += (line ? " " : "  ") + e;
  }
  if (line) rows.push(line);
  if (rows.length <= maxLines) return rows;
  const per = Math.ceil(entries.length / maxLines), out: string[] = [];
  for (let i = 0; i < entries.length; i += per) out.push("  " + entries.slice(i, i + per).join(" "));
  return out;
}

/** the source text of the generated table: entries packed several to a line, sorted by id */
export function anchorSource(model: Model): string {
  const all: Record<string, number> = {};
  for (const s of model.screens) Object.assign(all, bottomAnchors(s));
  const rows = packRows(Object.keys(all).sort().map((id) => `${lit(id)}: ${all[id]},`));
  return [
    header("distance in dp from the bottom of the frame, for parts anchored to the screen bottom", model.title),
    "export const anchors: Record<string, number> = {", ...rows, "};",
  ].join("\n");
}
