// Backend lists (decision D2): a listItem run of 2+ rows with no switch/checked row, and the
// cards of a screen when it has 2 or more. Other parts stay as drawn.
import type { Box, ListSource, Node, Part } from "./model.ts";

type Group = Extract<Node, { type: "group" }>;
const seq = (i: number) => String(i).padStart(4, "0");

const isBackendRun = (g: Group) =>
  g.parts.length >= 2 && g.parts.every((p) => p.kind === "listItem" && !p.trailingSwitch && !p.checked);

const union = (boxes: Box[]): Box => {
  const l = Math.min(...boxes.map((b) => b.x));
  const t = Math.min(...boxes.map((b) => b.y));
  const r = Math.max(...boxes.map((b) => b.x + b.w));
  const bt = Math.max(...boxes.map((b) => b.y + b.h));
  return { x: l, y: t, w: r - l, h: bt - t };
};

const rowsOf = (parts: Part[]) => parts.map((p, i) => ({ ...p, seq: seq(i) }));

/** replaces backend lists in a screen's nodes; returns the new nodes and the lists found */
export function extractLists(screenId: string, nodes: Node[]): { nodes: Node[]; lists: ListSource[] } {
  const lists: ListSource[] = [];
  const out: Node[] = [];
  const cardGroups = nodes.filter((n): n is Group => n.type === "group" && n.parts.length === 1 && n.parts[0].kind === "card");
  const cardFeed = cardGroups.length >= 2;
  let cardsPlaced = false;
  for (const n of nodes) {
    if (n.type === "group" && isBackendRun(n)) {
      const list: ListSource = { id: n.id, screenId, itemKind: "listItem", columns: 1, rows: rowsOf(n.parts) };
      lists.push(list);
      out.push({ type: "list", id: n.id, box: n.box, list });
    } else if (cardFeed && n.type === "group" && cardGroups.includes(n)) {
      if (cardsPlaced) continue;
      cardsPlaced = true;
      const ordered = [...cardGroups].sort((a, b) => a.box.y - b.box.y || a.box.x - b.box.x);
      const columns = new Set(ordered.map((g) => g.box.x)).size;
      const list: ListSource = { id: ordered[0].id, screenId, itemKind: "card", columns, rows: rowsOf(ordered.map((g) => g.parts[0])) };
      lists.push(list);
      out.push({ type: "list", id: list.id, box: union(ordered.map((g) => g.box)), list });
    } else out.push(n);
  }
  return { nodes: out, lists };
}
