// Walks a container tree into JSX lines and CSS: one element per node, each part drawn once.
import type { Breakpoints, Flow } from "../../core/flow-model.ts";
import type { Node } from "../../core/model.ts";
import { cssFor, gridCss } from "./flowcss.ts";
import { prop } from "./jsx.ts";
import { listIdent } from "./lists.ts";
import { blockOf, partLines, type View } from "./screenlayout.ts";

/** a node as lines: its opening, its children, its closing; and what it needs imported */
export type Piece = { open: string[]; kids: Piece[]; close: string[]; css: string[]; ui: Set<string>; lists: Set<string> };

export type Walk = { view: View; labels: Record<string, string>; bp: Breakpoints; prefix: string };

const slug = (s: string) => s.replace(/[^A-Za-z0-9_-]+/g, "-");
const pad = (depth: number) => "  ".repeat(depth + 3);
const tag = (cls: string, extra = "") => `<div ${prop("className", cls)}${extra}>`;

function leaf(n: Node, f: Flow, cls: string, w: Walk, depth: number): Piece {
  const ind = pad(depth);
  const ui = new Set<string>();
  const lists = new Set<string>();
  const open = [ind + tag(cls, n.type === "group" ? ` ${prop("data-group", n.id)}` : "")];
  if (n.type === "list") {
    lists.add(listIdent(n.list));
    open.push(`${ind}  <${listIdent(n.list)} go={go} ${prop("gridClass", cls + "-grid")} />`);
  } else {
    const inner = partLines(n.parts, w.view, w.labels, ind + "  ");
    inner.ui.forEach((u) => ui.add(u));
    open.push(...inner.lines);
  }
  const css = n.type === "list" ? [...cssFor(cls, f, w.bp), ...gridCss(cls, f, w.bp, n.list.columns)] : cssFor(cls, f, w.bp);
  return { open, kids: [], close: [ind + "</div>"], css, ui, lists };
}

export function walk(f: Flow, w: Walk, depth = 0): Piece {
  const cls = `${w.prefix}-${slug(f.id)}`;
  if (f.type === "leaf") return leaf(f.node, f, cls, w, depth);
  const ind = pad(depth);
  if (f.type === "free") {
    // absolutely placed groups, as in a screen without containers: Place gives each its left and top
    const blocks = f.children.flatMap((c) => (c.type === "leaf" ? [blockOf(c.node, { ...w.view, w: f.w }, w.labels)] : []));
    const ui = new Set(blocks.flatMap((b) => [...b.ui]).concat("layout"));
    const lists = new Set(blocks.flatMap((b) => [...b.lists]));
    return { open: [ind + tag(cls), ...blocks.flatMap((b) => b.lines)], kids: [], close: [ind + "</div>"], css: cssFor(cls, f, w.bp), ui, lists };
  }
  const kids = f.children.map((c) => walk(c, w, depth + 1));
  const sum = (pick: (p: Piece) => Iterable<string>) => new Set(kids.flatMap((k) => [...pick(k)]));
  return { open: [ind + tag(cls)], kids, close: [ind + "</div>"], css: cssFor(cls, f, w.bp, depth === 0), ui: sum((k) => k.ui), lists: sum((k) => k.lists) };
}

/** every line of a piece, in order */
export const linesOf = (p: Piece): string[] => [...p.open, ...p.kids.flatMap(linesOf), ...p.close];
/** the CSS of a piece and everything inside it */
export const cssOf = (p: Piece): string[] => [...p.css, ...p.kids.flatMap(cssOf)];
