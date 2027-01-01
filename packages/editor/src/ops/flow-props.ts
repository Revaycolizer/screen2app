// Changing what a container or a part of a tree says: its settings per size, where it shows, its kind.
import { FIELDS, LEAF_FIELDS, LIST_FIELDS, SIZES, type Size } from "../../../screen2app/src/core/flow-model.ts";
import { clone } from "./find.ts";
import { isBox, type Raw } from "./flow.ts";
import { isListLeaf } from "./flow-list.ts";
import { locateNode } from "./flow-tree.ts";
import type { Design } from "./types.ts";

export type Value = string | number | boolean | undefined;

/** set one field of a node at a size: Phone writes the node itself, Tablet and Desktop its `at`; undefined removes it */
export function setNodeProp(d: Design, id: string, size: Size, key: string, value: Value): Design {
  const next = clone(d);
  const a = locateNode(next, id);
  if (!a) throw new Error(`nothing "${id}" in a tree`);
  const allowed: readonly string[] = isBox(a.node) && a.node.box !== "free" ? FIELDS : isListLeaf(next, id) ? LIST_FIELDS : LEAF_FIELDS;
  if (!allowed.includes(key)) throw new Error(`"${key}" is not a setting of this ${isBox(a.node) ? String(a.node.box) : "part"}`);
  if (key === "dir" && size === "phone") throw new Error('"dir" is set from tablet or desktop; the kind is the phone direction');
  const at = (a.node.at ?? {}) as Record<string, Raw>;
  const target = size === "phone" ? a.node : (at[size] ??= {});
  if (value === undefined || value === "") delete target[key];
  else target[key] = value;
  for (const s of SIZES) if (at[s] && !Object.keys(at[s]).length) delete at[s];
  if (Object.keys(at).length) a.node.at = at;
  else delete a.node.at;
  return next;
}

/** row, column or grid */
export function setKind(d: Design, id: string, kind: "row" | "column" | "grid"): Design {
  const next = clone(d);
  const a = locateNode(next, id);
  if (!a || !isBox(a.node) || a.node.box === "free") throw new Error(`"${id}" is not a row, column or grid`);
  a.node.box = kind;
  return next;
}

/** show or hide a node at a size; it is never hidden at every size */
export function setShow(d: Design, id: string, size: Size, visible: boolean): Design {
  const next = clone(d);
  const a = locateNode(next, id);
  if (!a) throw new Error(`nothing "${id}" in a tree`);
  const now = new Set<Size>((a.node.show as Size[] | undefined) ?? SIZES);
  if (visible) now.add(size);
  else if (now.size > 1) now.delete(size);
  const list = SIZES.filter((s) => now.has(s));
  if (list.length === SIZES.length) delete a.node.show;
  else a.node.show = list;
  return next;
}

/** the sizes where tablet and desktop begin; Phone is everything below tablet */
export function setBreakpoints(d: Design, patch: { tablet?: number; desktop?: number }): Design {
  const next = clone(d);
  const cur = (next.breakpoints ?? { tablet: 600, desktop: 1024 }) as { tablet: number; desktop: number };
  const bp = { ...cur, ...patch };
  if (!Number.isInteger(bp.tablet) || !Number.isInteger(bp.desktop) || bp.tablet < 320 || bp.desktop <= bp.tablet) throw new Error("tablet is at least 320 and desktop is above tablet");
  if (bp.tablet === 600 && bp.desktop === 1024) delete next.breakpoints;
  else next.breakpoints = bp;
  return next;
}
