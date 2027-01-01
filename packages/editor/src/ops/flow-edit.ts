// Changing the container tree of a screen: where a new part goes, and what a delete leaves behind.
import { clone, nodesOf } from "./find.ts";
import { deleteItem } from "./edit.ts";
import { boxes, isBox, kids, prune, type Raw } from "./flow.ts";
import { insertItem } from "./insert.ts";
import type { Design } from "./types.ts";

/** a new part on a flowed screen: its own group, placed at the end of `into` (a container id), or of the screen's root */
export function insertFlowed(d: Design, kind: string, frameId: string, into: string | null): { design: Design; id: string } {
  const r = insertItem(d, kind, { frameId });
  const next = clone(r.design);
  const gid = next.groups.at(-1)!.id;
  const frame = next.frames.find((f) => f.id === frameId)!;
  const target = (into ? boxes(next).get(into)?.node : undefined) ?? (frame.root as Raw);
  (target.children = kids(target)).push({ group: gid });
  return { design: next, id: r.id };
}

/** a copy of a part placed by id (not by its group) is placed right after the original */
export function placeCopy(d: Design, id: string, copyId: string): Design {
  const next = clone(d);
  for (const f of next.frames) {
    if (!f.root) continue;
    for (const n of nodesOf(f.root as Raw).filter(isBox)) {
      const i = kids(n).findIndex((c) => c.part === id);
      if (i >= 0) { kids(n).splice(i + 1, 0, { part: copyId }); return next; }
    }
  }
  return next;
}

/** the container an item is placed in (by its group or by its own id), or null */
export function parentBox(d: Design, itemId: string): string | null {
  const gid = d.groups.find((g) => g.items.some((i) => i.id === itemId))?.id;
  for (const [id, b] of boxes(d)) if (kids(b.node).some((c) => (gid !== undefined && c.group === gid) || c.part === itemId)) return id;
  return null;
}

/** delete a container with everything in it; a screen's top container stays */
export function deleteBox(d: Design, id: string): Design {
  const next = clone(d);
  const b = boxes(next).get(id);
  if (!b) throw new Error(`no container "${id}"`);
  if (!b.parent) throw new Error("a screen's top container cannot be deleted");
  const inside = nodesOf(b.node);
  b.parent.children = kids(b.parent).filter((c) => c !== b.node);
  const gone = new Set(inside.flatMap((n) => (typeof n.group === "string" ? [n.group] : [])));
  next.groups = next.groups.filter((g) => !gone.has(g.id));
  let out = next;
  for (const n of inside) if (typeof n.part === "string" && out.groups.some((g) => g.items.some((i) => i.id === n.part))) out = deleteItem(out, n.part);
  return prune(out);
}
