// Canvas design JSON -> neutral Model. Screen membership is geometric, like Canvas
// `frameOfGroup`: a group belongs to the first screen that contains its center.
import { desktopOf } from "./desktop.ts";
import { isRenderMode } from "./render.ts";
import { dataOf } from "./data.ts";
import { serverOf } from "./server.ts";
import { buildFlow, flowedGroups, leavesOf, type Held } from "./flow-build.ts";
import { DEFAULT_BREAKPOINTS } from "./flow-model.ts";
import { formOf, groupBox, noValidation } from "./group-box.ts";
import { extractLists } from "./lists.ts";
import type { Layout, Model, Node, Part, Screen } from "./model.ts";
import { linkOf, partOf } from "./parts.ts";
import { routesFor } from "./slug.ts";
import { themeOf } from "./theme.ts";
import { colorsOf } from "./colors.ts";
import { validateDesign, type DesignDoc } from "./validate.ts";
import { isLarge, LARGE_SIZE } from "./validate-layouts.ts";

type Frame = { id: string; name: string; x: number; y: number; w: number; h: number; raw: Record<string, unknown> };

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
  const flowed = flowedGroups(doc.frames, doc.groups); // placed by a container tree, not by position
  const held = new Map<string, { g: DesignDoc["groups"][number]; parts: Part[] }>();
  for (const g of doc.groups) {
    const parts = g.items.map((it) => partOf(it, routes, doc.components));
    parts.forEach((p) => kinds.add(p.kind));
    held.set(g.id, { g, parts });
    if (flowed.has(g.id)) continue;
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
  const opened = new Set<string>();
  const allParts = [...held.values()].flatMap((h) => h.parts);
  for (const p of allParts) for (const l of [p.action, ...Object.values(p.actions)]) if (l?.open) opened.add(l.open);
  for (const p of allParts) if (opened.has(p.id)) p.overlay = true;
  const lists: Model["lists"] = [];
  const largeLists: Model["lists"] = []; // after every Phone list: generated tests use the first list
  const layoutOf = (f: Frame, screenId: string, into: Model["lists"]): Layout => {
    const extracted = extractLists(screenId, nodesByFrame.get(f.id)!);
    into.push(...extracted.lists);
    return { w: f.w, h: f.h, length: Math.max(f.h, typeof f.raw.length === "number" ? f.raw.length : f.h), nodes: extracted.nodes, form: formOf(extracted.nodes) };
  };
  const breakpoints = doc.breakpoints ?? DEFAULT_BREAKPOINTS;
  const heldBy = (f: Frame): Held => ({
    screenId: f.id,
    part: (id) => [...held.values()].flatMap((h) => h.parts).find((p) => p.id === id)!,
    group: (id) => {
      const { g, parts } = held.get(id)!;
      const box = groupBox(g, parts);
      return { type: "group", id, axis: g.axis === "y" ? "y" : "x", box: { ...box, x: box.x - f.x, y: box.y - f.y }, parts };
    },
  });
  const screens: Screen[] = screenFrames.map((f) => {
    const swipe: Screen["swipe"] = {};
    const sw = (f.raw.swipe ?? {}) as Record<string, unknown>;
    for (const dir of Object.keys(sw).sort()) {
      const l = linkOf({ to: sw[dir], transition: "slide" }, routes);
      if (l) swipe[dir] = l;
    }
    const big = frames.find((b) => b.raw.of === f.id);
    const large = big ? noValidation(layoutOf(big, f.id, largeLists), f.id) : undefined;
    const built = f.raw.root ? buildFlow(f.raw.root as Record<string, unknown>, heldBy(f)) : null;
    if (built) lists.push(...built.lists);
    const phone = built ? { ...layoutOf(f, f.id, []), nodes: leavesOf(built.flow), form: formOf(leavesOf(built.flow)) } : layoutOf(f, f.id, lists);
    return {
      ...(isRenderMode(f.raw.render) ? { render: f.raw.render } : {}), ...(f.raw.renderLists === "server" ? { serverLists: true as const } : {}), id: f.id, name: f.name, note: typeof f.raw.note === "string" ? f.raw.note : null,
      route: routes.get(f.id)!.route, ident: routes.get(f.id)!.ident, w: phone.w, h: phone.h, length: phone.length,
      bg: typeof f.raw.bg === "string" ? f.raw.bg : "surface", swipe, nodes: phone.nodes, form: phone.form, ...(large ? { large } : {}), ...(built ? { flow: { root: built.flow, breakpoints } } : {}),
    };
  });
  lists.push(...largeLists);
  return { title: doc.title ?? "App", brief: doc.brief ?? "", screens, lists, theme: themeOf(doc), ...(colorsOf(doc.colors) ? { colors: colorsOf(doc.colors)! } : {}), ...(opened.size ? { overlays: [...opened].sort() } : {}), ...(isRenderMode(doc.renderMode) ? { renderMode: doc.renderMode } : {}), ...(dataOf(doc.data) ? { data: dataOf(doc.data)! } : {}), ...(serverOf(doc.server) ? { server: serverOf(doc.server)! } : {}), ...(doc.desktop ? { desktop: desktopOf(doc.desktop)! } : {}), kinds: [...kinds].sort() };
}
