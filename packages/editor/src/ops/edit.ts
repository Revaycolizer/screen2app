import { clone, locate, uniqueId } from "./find.ts";
import type { Design } from "./types.ts";

export type Value = string | number | boolean | null | undefined;

/** set one property of an item; `undefined` removes it. Id and kind are not editable here. */
export function setProp(d: Design, id: string, key: string, value: Value): Design {
  if (key === "id" || key === "kind") throw new Error(`"${key}" cannot be changed`);
  const next = clone(d);
  const f = locate(next, id);
  if (!f) throw new Error(`no item "${id}"`);
  if (value === undefined) delete f.item[key];
  else f.item[key] = value;
  return next;
}

/** remove an item; a group left empty goes with it */
export function deleteItem(d: Design, id: string): Design {
  const next = clone(d);
  const f = locate(next, id);
  if (!f) throw new Error(`no item "${id}"`);
  f.group.items.splice(f.index, 1);
  next.groups = next.groups.filter((g) => g.items.length > 0);
  return unlinkOpens(next, id);
}

/** links that opened a removed part would lead nowhere, so they go with it */
function unlinkOpens(d: Design, id: string): Design {
  const opens = (l: unknown) => typeof l === "object" && l !== null && (l as { open?: unknown }).open === id;
  for (const i of d.groups.flatMap((g) => g.items)) {
    if (opens(i.action)) delete i.action;
    const a = i.actions as Record<string, unknown> | undefined;
    if (!a) continue;
    for (const k of Object.keys(a)) if (opens(a[k])) delete a[k];
    if (!Object.keys(a).length) delete i.actions;
  }
  return d;
}

/** copy an item right after the original, with a fresh id */
export function duplicateItem(d: Design, id: string): { design: Design; id: string } {
  const next = clone(d);
  const f = locate(next, id);
  if (!f) throw new Error(`no item "${id}"`);
  const copyId = uniqueId(next, `${id}-copy`);
  f.group.items.splice(f.index + 1, 0, { ...clone(f.item), id: copyId });
  return { design: next, id: copyId };
}

/** move a group (the unit of position: a node has no x/y of its own) */
export function moveGroup(d: Design, groupId: string, x: number, y: number): Design {
  const next = clone(d);
  const g = next.groups.find((x2) => x2.id === groupId);
  if (!g) throw new Error(`no group "${groupId}"`);
  g.x = Math.round(x);
  g.y = Math.round(y);
  return next;
}
