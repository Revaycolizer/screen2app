// Moving things around in a screen's container tree: wrap, ungroup, reorder, move into another container.
import { clone, nodesOf, uniqueId } from "./find.ts";
import { boxes, isBox, kids, type Raw } from "./flow.ts";
import type { Design, Frame } from "./types.ts";

export type Located = { node: Raw; parent: Raw | null; frame: Frame };

/** a container by its id, or the place that holds a part or group (by its id): the node, what it sits in, and its screen */
export function locateNode(d: Design, id: string): Located | null {
  const box = boxes(d).get(id);
  if (box) return box;
  const gid = d.groups.find((g) => g.id === id || g.items.some((i) => i.id === id))?.id;
  for (const frame of d.frames) {
    if (!frame.root) continue;
    for (const parent of nodesOf(frame.root as Raw).filter(isBox)) {
      const node = kids(parent).find((c) => c.part === id || (gid !== undefined && c.group === gid));
      if (node) return { node, parent, frame };
    }
  }
  return null;
}

/** `free` holds groups only, placed by their own x and y */
const fits = (into: Raw, node: Raw) => into.box !== "free" || typeof node.group === "string";

/** put `id` before or after `targetId`, or at the end of the container `targetId` */
export function moveNode(d: Design, id: string, targetId: string, where: "before" | "after" | "inside"): Design {
  const next = clone(d);
  const a = locateNode(next, id);
  const t = locateNode(next, targetId);
  if (!a || !t) throw new Error("nothing to move there");
  if (!a.parent) throw new Error("a screen's top container cannot be moved");
  if (nodesOf(a.node).includes(t.node)) throw new Error("a container cannot go inside itself");
  const into = where === "inside" ? t.node : t.parent;
  if (!into || !isBox(into)) throw new Error(where === "inside" ? "only a container holds parts" : "nothing goes beside the top container");
  if (!fits(into, a.node)) throw new Error("a free layout holds groups only");
  a.parent.children = kids(a.parent).filter((c) => c !== a.node);
  const list = kids(into);
  const i = where === "inside" ? list.length : list.indexOf(t.node) + (where === "after" ? 1 : 0);
  list.splice(i, 0, a.node);
  into.children = list;
  return next;
}

/** one step earlier or later among its siblings */
export function reorder(d: Design, id: string, delta: -1 | 1): Design {
  const next = clone(d);
  const a = locateNode(next, id);
  if (!a?.parent) throw new Error("nothing to move");
  const list = kids(a.parent);
  const i = list.indexOf(a.node);
  const j = Math.min(list.length - 1, Math.max(0, i + delta));
  [list[i], list[j]] = [list[j], list[i]];
  return next;
}

/** a new row, column or grid around a part or container */
export function wrap(d: Design, id: string, kind: "row" | "column" | "grid"): { design: Design; id: string } {
  const next = clone(d);
  const a = locateNode(next, id);
  if (!a) throw new Error(`nothing "${id}" to wrap`);
  if (a.parent?.box === "free") throw new Error("a free layout holds groups only");
  const box: Raw = { box: kind, id: uniqueId(next, `${a.frame.id}-box`), children: [a.node] };
  if (a.parent) kids(a.parent).splice(kids(a.parent).indexOf(a.node), 1, box);
  else a.frame.root = box;
  return { design: next, id: box.id as string };
}

/** a container's contents move into the one around it; the container goes */
export function ungroup(d: Design, id: string): Design {
  const next = clone(d);
  const a = locateNode(next, id);
  if (!a || !isBox(a.node)) throw new Error(`no container "${id}"`);
  if (!a.parent) throw new Error("a screen's top container stays");
  if (a.node.box === "free") throw new Error("a free layout keeps its parts at their positions");
  const list = kids(a.parent);
  list.splice(list.indexOf(a.node), 1, ...kids(a.node));
  return next;
}
