// Editing the container tree of a screen (`frame.root`) as the raw design file holds it.
import { idsOf } from "../../../screen2app/src/core/flow-build.ts";
import { clone, nodesOf, uniqueId } from "./find.ts";
import type { Design, Frame } from "./types.ts";

export type Raw = Record<string, unknown>;
export const kids = (n: Raw): Raw[] => (Array.isArray(n.children) ? (n.children as Raw[]) : []);
export const isBox = (n: Raw) => n.box !== undefined;

/** a frame built from containers */
export const isFlowed = (f: Frame | undefined): boolean => !!f?.root;

/** every container with its screen and the list it sits in (null for a root) */
export function boxes(d: Design): Map<string, { node: Raw; frame: Frame; parent: Raw | null }> {
  const out = new Map<string, { node: Raw; frame: Frame; parent: Raw | null }>();
  for (const frame of d.frames) {
    if (!frame.root) continue;
    const walk = (n: Raw, parent: Raw | null) => {
      if (isBox(n) && typeof n.id === "string") out.set(n.id, { node: n, frame, parent });
      kids(n).forEach((c) => walk(c, n));
    };
    walk(frame.root as Raw, null);
  }
  return out;
}

/** a copy where every container has an id written in the file (box ids must not change when the tree does) */
export function withBoxIds(d: Design): Design {
  if (!d.frames.some((f) => f.root)) return d;
  const next = clone(d);
  const taken = new Set<string>();
  for (const f of next.frames) {
    if (!f.root) continue;
    let n = 0;
    const ids = idsOf(f.root as Raw);
    for (const node of ids.keys()) {
      if (!isBox(node) || typeof node.id === "string") continue;
      let id: string;
      do id = uniqueId(next, `${f.id}-box${++n}`); while (taken.has(id));
      taken.add(id);
      node.id = id;
    }
  }
  return next;
}

/** drop the places that name a group or part that is gone (after a delete) */
export function prune(d: Design): Design {
  const next = clone(d);
  const groups = new Set(next.groups.map((g) => g.id));
  const items = new Set(next.groups.flatMap((g) => g.items.map((i) => i.id)));
  const alive = (c: Raw) => (typeof c.group === "string" ? groups.has(c.group) : typeof c.part === "string" ? items.has(c.part) : true);
  for (const f of next.frames) if (f.root) nodesOf(f.root as Raw).filter(isBox).forEach((n) => (n.children = kids(n).filter(alive)));
  return next;
}
