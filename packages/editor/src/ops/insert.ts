import { clone, uniqueId } from "./find.ts";
import { startOf } from "./items.ts";
import { WIDE } from "./adapt.ts";
import { isLargeFrame, LARGE } from "./layouts.ts";
import type { Design, Item } from "./types.ts";

const WORDS: Record<string, string> = { fab: "Add", topAppBar: "Title", text: "Text", button: "Button", textField: "Label", datePicker: "Date", timePicker: "Time" };

/** the fields the schema requires on every node, with neutral defaults */
export function newItem(d: Design, kind: string): Item {
  return { id: uniqueId(d, kind.replace(/^custom:/, "").replace(/[A-Z]/g, (c) => "-" + c.toLowerCase()).replace(/^-/, "")), kind, label: kind.startsWith("custom:") ? "" : WORDS[kind] ?? kind, icon: null, variant: "filled", ...startOf(kind) };
}

/** add a node at the end of a group; with no group, start a new one on the frame (inset 16 dp, 100 dp down) */
export function insertItem(d: Design, kind: string, target: { groupId: string } | { frameId: string }): { design: Design; id: string } {
  const next = clone(d);
  const item = newItem(next, kind);
  if ("groupId" in target) {
    const g = next.groups.find((x) => x.id === target.groupId);
    if (!g) throw new Error(`no group "${target.groupId}"`);
    g.items.push(item);
  } else {
    const f = next.frames.find((x) => x.id === target.frameId);
    if (!f) throw new Error(`no screen "${target.frameId}"`);
    const wide = isLargeFrame(f) && WIDE.has(kind); // a bar in a Large layout spans it
    if (wide) item.size = typeof f.w === "number" ? f.w : LARGE.w;
    next.groups.push({ id: uniqueId(next, `g-${f.id}-${item.id}`), x: wide ? f.x : f.x + 16, y: f.y + 100, axis: "y", items: [item] });
  }
  return { design: next, id: item.id };
}
