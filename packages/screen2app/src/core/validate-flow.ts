// Checks `breakpoints` and `frames[].root`: the container tree of a responsive screen.
import { SIZES } from "./flow-model.ts";

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const ALIGN = ["start", "center", "end", "stretch"];
const JUSTIFY = ["start", "center", "end", "between", "around"];
const BOXES = ["row", "column", "grid", "free"];
const MAX_DEPTH = 12;
const MAX_NODES = 500;

type Ctx = { items: Set<string>; holds: Map<string, string[]>; used: Map<string, string>; boxIds: Set<string>; nodes: number; out: string[] };

function fields(o: Record<string, unknown>, at: string, dir: boolean, out: string[]) {
  for (const k of ["gap", "pad"]) if (o[k] !== undefined && !(isNum(o[k]) && o[k] >= 0 && o[k] <= 200)) out.push(`${at}: ${k} must be a number from 0 to 200`);
  if (o.align !== undefined && !ALIGN.includes(o.align as string)) out.push(`${at}: align must be one of ${ALIGN.join(", ")}`);
  if (o.justify !== undefined && !JUSTIFY.includes(o.justify as string)) out.push(`${at}: justify must be one of ${JUSTIFY.join(", ")}`);
  if (o.wrap !== undefined && typeof o.wrap !== "boolean") out.push(`${at}: wrap must be true or false`);
  if (o.columns !== undefined && !(Number.isInteger(o.columns) && (o.columns as number) >= 1 && (o.columns as number) <= 12)) out.push(`${at}: columns must be a whole number from 1 to 12`);
  for (const k of ["width", "height"]) if (o[k] !== undefined && !(o[k] === "fill" || o[k] === "hug" || (isNum(o[k]) && o[k] > 0))) out.push(`${at}: ${k} must be "fill", "hug" or a number above 0`);
  if (o.maxWidth !== undefined && !(isNum(o.maxWidth) && o.maxWidth > 0)) out.push(`${at}: maxWidth must be a number above 0`);
  if (o.dir !== undefined && (!dir || (o.dir !== "row" && o.dir !== "column"))) out.push(`${at}: dir is "row" or "column", and can only be set under "at"`);
}

function claim(c: Ctx, ids: string[], at: string) {
  for (const id of ids) {
    if (c.used.has(id)) c.out.push(`${at}: part "${id}" is already placed at ${c.used.get(id)}`);
    c.used.set(id, at);
  }
}

function node(n: unknown, at: string, depth: number, inFree: boolean, c: Ctx) {
  if (!isObj(n)) return void c.out.push(`${at}: not an object`);
  if (++c.nodes > MAX_NODES) return void (c.nodes === MAX_NODES + 1 && c.out.push(`root: more than ${MAX_NODES} nodes`));
  if (depth > MAX_DEPTH) return void c.out.push(`${at}: nested deeper than ${MAX_DEPTH} levels`);
  const kind = [n.box, n.part, n.group].filter((v) => v !== undefined).length;
  if (kind !== 1) return void c.out.push(`${at}: needs exactly one of box, part or group`);
  if (n.show !== undefined && !(Array.isArray(n.show) && n.show.length > 0 && n.show.every((s) => SIZES.includes(s as never)))) c.out.push(`${at}: show must list sizes from ${SIZES.join(", ")}`);
  if (typeof n.id === "string") { if (c.boxIds.has(n.id)) c.out.push(`${at}: duplicate id "${n.id}"`); c.boxIds.add(n.id); }
  const container = n.box !== undefined;
  if (container && !BOXES.includes(n.box as string)) return void c.out.push(`${at}: box must be one of ${BOXES.join(", ")}`);
  if (typeof n.part === "string") c.items.has(n.part) ? claim(c, [n.part], at) : c.out.push(`${at}: names no part "${n.part}"`);
  else if (typeof n.group === "string") c.holds.has(n.group) ? claim(c, c.holds.get(n.group)!, at) : c.out.push(`${at}: names no group "${n.group}"`);
  else if (!container) c.out.push(`${at}: part and group must be ids`);
  if (inFree && !(typeof n.group === "string")) c.out.push(`${at}: a free container holds groups (placed by their x and y)`);
  const free = n.box === "free";
  fields(n, at, false, c.out);
  if (n.at !== undefined) {
    if (!isObj(n.at)) c.out.push(`${at}.at: must be an object`);
    else for (const [size, o] of Object.entries(n.at)) {
      if (size !== "tablet" && size !== "desktop") c.out.push(`${at}.at: "${size}" is not "tablet" or "desktop"`);
      else if (!isObj(o)) c.out.push(`${at}.at.${size}: not an object`);
      else fields(o, `${at}.at.${size}`, container && !free, c.out);
    }
  }
  if (free) for (const k of ["w", "h"]) if (!(isNum(n[k]) && n[k] > 0)) c.out.push(`${at}: a free container needs ${k} above 0`);
  if (container) {
    if (!Array.isArray(n.children)) return void c.out.push(`${at}: children must be a list`);
    n.children.forEach((ch, i) => node(ch, `${at}.children[${i}]`, depth + 1, free, c));
  } else if (n.children !== undefined) c.out.push(`${at}: a part or group has no children`);
}

/** problems with `breakpoints` and every frame's `root` */
export function flowProblems(doc: { breakpoints?: unknown; frames: unknown[]; groups: { id: string; items: Record<string, unknown>[] }[] }): string[] {
  const out: string[] = [];
  const b = doc.breakpoints;
  if (b !== undefined) {
    if (!isObj(b) || !Number.isInteger(b.tablet) || !Number.isInteger(b.desktop)) out.push("breakpoints: needs whole numbers tablet and desktop");
    else if ((b.tablet as number) < 320 || (b.desktop as number) <= (b.tablet as number)) out.push("breakpoints: tablet is at least 320 and desktop is above tablet");
  }
  const rooted = new Set(doc.frames.flatMap((f) => (isObj(f) && f.root !== undefined ? [String(f.id)] : [])));
  doc.frames.forEach((f, i) => { if (isObj(f) && typeof f.of === "string" && rooted.has(f.of)) out.push(`frames[${i}]: screen "${f.of}" is built from containers; it has sizes, not a large layout`); });
  const items = new Set(doc.groups.flatMap((g) => g.items.map((i) => String(i.id))));
  const holds = new Map(doc.groups.map((g) => [g.id, g.items.map((i) => String(i.id))]));
  const used = new Map<string, string>();
  const boxIds = new Set<string>();
  doc.frames.forEach((f, i) => {
    if (!isObj(f) || f.root === undefined) return;
    const at = `frames[${i}].root`;
    if (f.of !== undefined || f.size !== undefined) return void out.push(`frames[${i}]: a large layout cannot have a root`);
    if (!isObj(f.root) || f.root.box === undefined) return void out.push(`${at}: must be a box (row, column, grid or free)`);
    node(f.root, at, 0, false, { items, holds, used, boxIds, nodes: 0, out });
  });
  return out;
}
