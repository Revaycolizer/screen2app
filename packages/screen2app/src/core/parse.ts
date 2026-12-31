// Canvas design JSON -> neutral Model. Screen membership is geometric, like Canvas
// `frameOfGroup`: a group belongs to the first screen that contains its center.
import { defaultSize, INPUT_KINDS } from "./kinds.ts";
import { extractLists } from "./lists.ts";
import type { Box, Layout, Model, Node, Part, Screen } from "./model.ts";
import { linkOf, partOf } from "./parts.ts";
import { routesFor } from "./slug.ts";
import { themeOf } from "./theme.ts";
import { validateDesign, type DesignDoc } from "./validate.ts";
import { isLarge, LARGE_SIZE } from "./validate-layouts.ts";

const GAP = 3; // Canvas connected-run spacing (lib/tokens.ts GAP)

type Frame = { id: string; name: string; x: number; y: number; w: number; h: number; raw: Record<string, unknown> };

function groupBox(g: DesignDoc["groups"][number], parts: Part[]): Box {
  const sizes = parts.map(defaultSize);
  const along = g.axis === "y" ? "h" : "w";
  const across = g.axis === "y" ? "w" : "h";
  const main = sizes.reduce((s, z) => s + z[along], 0) + GAP * (sizes.length - 1);
  const cross = Math.max(...sizes.map((z) => z[across]));
  return g.axis === "y" ? { x: g.x, y: g.y, w: cross, h: main } : { x: g.x, y: g.y, w: main, h: cross };
}

function formOf(nodes: Node[]): Screen["form"] {
  const parts = nodes.flatMap((n) => (n.type === "group" ? n.parts : []));
  if (!parts.some((p) => INPUT_KINDS.includes(p.kind))) return null;
  const submit = parts.find((p) => p.kind === "button" && p.action && p.variant === "filled") ?? parts.find((p) => p.kind === "button" && p.action);
  return { submit: submit?.id ?? null };
}

/** the server checks a form by the Phone layout's ids, so a Large layout may not hold x-validate fields (yet) */
function noValidation(l: Layout, screenId: string): Layout {
  const bad = l.nodes.flatMap((n) => (n.type === "group" ? n.parts : [])).find((p) => p.validate);
  if (bad) throw new Error(`invalid design:\n  - x-validate on ${bad.id}: the large layout of screen "${screenId}" cannot hold validated fields yet`);
  return l;
}

export function parseDesign(input: unknown): Model {
  const v = validateDesign(input);
  if (!v.ok) throw new Error("invalid design:\n  - " + v.problems.join("\n  - "));
  const doc = v.doc;
  const frames: Frame[] = doc.frames.map((f) => {
    const big = isLarge(f);
    return {
      id: String(f.id), name: String(f.name), x: Number(f.x), y: Number(f.y),
      w: typeof f.w === "number" ? f.w : big ? LARGE_SIZE.w : 412, h: typeof f.h === "number" ? f.h : big ? LARGE_SIZE.h : 892, raw: f,
    };
  });
  const screenFrames = frames.filter((f) => !isLarge(f.raw));
  const routes = routesFor(screenFrames.map((f) => f.id));
  const nodesByFrame = new Map<string, Node[]>(frames.map((f) => [f.id, []]));
  const kinds = new Set<string>();
  for (const g of doc.groups) {
    const parts = g.items.map((it) => partOf(it, routes));
    parts.forEach((p) => kinds.add(p.kind));
    const box = groupBox(g, parts);
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;
    const f = frames.find((fr) => {
      const len = typeof fr.raw.length === "number" ? Math.max(fr.h, fr.raw.length) : fr.h;
      return cx >= fr.x && cx <= fr.x + fr.w && cy >= fr.y && cy <= fr.y + len;
    });
    if (!f) continue; // loose parts outside every screen are not part of the app (as in Canvas)
    const rel = { ...box, x: box.x - f.x, y: box.y - f.y };
    nodesByFrame.get(f.id)!.push({ type: "group", id: g.id, axis: g.axis === "y" ? "y" : "x", box: rel, parts });
  }
  const lists: Model["lists"] = [];
  const largeLists: Model["lists"] = []; // after every Phone list: generated tests use the first list
  const layoutOf = (f: Frame, screenId: string, into: Model["lists"]): Layout => {
    const extracted = extractLists(screenId, nodesByFrame.get(f.id)!);
    into.push(...extracted.lists);
    return { w: f.w, h: f.h, length: Math.max(f.h, typeof f.raw.length === "number" ? f.raw.length : f.h), nodes: extracted.nodes, form: formOf(extracted.nodes) };
  };
  const screens: Screen[] = screenFrames.map((f) => {
    const swipe: Screen["swipe"] = {};
    const sw = (f.raw.swipe ?? {}) as Record<string, unknown>;
    for (const dir of Object.keys(sw).sort()) {
      const l = linkOf({ to: sw[dir], transition: "slide" }, routes);
      if (l) swipe[dir] = l;
    }
    const big = frames.find((b) => b.raw.of === f.id);
    const large = big ? noValidation(layoutOf(big, f.id, largeLists), f.id) : undefined;
    const phone = layoutOf(f, f.id, lists);
    return {
      id: f.id, name: f.name, note: typeof f.raw.note === "string" ? f.raw.note : null,
      route: routes.get(f.id)!.route, ident: routes.get(f.id)!.ident, w: phone.w, h: phone.h, length: phone.length,
      bg: typeof f.raw.bg === "string" ? f.raw.bg : "surface", swipe, nodes: phone.nodes, form: phone.form, ...(large ? { large } : {}),
    };
  });
  lists.push(...largeLists);
  return { title: doc.title ?? "App", brief: doc.brief ?? "", screens, lists, theme: themeOf(doc), kinds: [...kinds].sort() };
}
