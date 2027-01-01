// A part's own list of items: the destinations of a navigation bar, the tabs of a tab row, the icons of a toolbar, the options of a select.
import { clone, locate } from "./find.ts";
import type { Design, Item } from "./types.ts";

export type Entry = { label: string; icon: string | null };

/** the kinds that hold a list, with whether each entry has an icon, and the fewest entries it may keep */
export const LISTED: Record<string, { icons: boolean; min: number; noun: string }> = {
  bottomNav: { icons: true, min: 1, noun: "Destinations" }, navRail: { icons: true, min: 1, noun: "Destinations" },
  tabs: { icons: false, min: 1, noun: "Tabs" }, toolbar: { icons: true, min: 1, noun: "Actions" }, select: { icons: false, min: 1, noun: "Options" },
};

export const entriesOf = (item: Item): Entry[] => ((item.tabs as Entry[] | undefined) ?? []).map((t) => ({ label: t.label ?? "", icon: t.icon ?? null }));

function edit(d: Design, id: string, fn: (item: Item, list: Entry[]) => Entry[]): Design {
  const next = clone(d);
  const f = locate(next, id);
  if (!f || !LISTED[f.item.kind]) throw new Error(`item "${id}" has no list`);
  f.item.tabs = fn(f.item, entriesOf(f.item));
  const n = (f.item.tabs as Entry[]).length;
  if (typeof f.item.selected === "number" && f.item.selected >= n) f.item.selected = Math.max(0, n - 1);
  return next;
}

export const renameEntry = (d: Design, id: string, i: number, patch: Partial<Entry>): Design =>
  edit(d, id, (_, l) => { if (!l[i]) throw new Error(`no entry ${i}`); l[i] = { ...l[i], ...patch }; return l; });

export const addEntry = (d: Design, id: string): Design =>
  edit(d, id, (item, l) => { const icons = LISTED[item.kind].icons; return [...l, { label: `${icons ? "Item" : "Option"} ${l.length + 1}`, icon: icons ? "star" : null }]; });

/** removing entry `i` also removes its link and shifts the links of the entries after it */
export function removeEntry(d: Design, id: string, i: number): Design {
  const next = edit(d, id, (item, l) => {
    if (l.length <= LISTED[item.kind].min) throw new Error(`a ${item.kind} keeps at least ${LISTED[item.kind].min}`);
    return l.filter((_, k) => k !== i);
  });
  const item = locate(next, id)!.item;
  const old = (item.actions as Record<string, unknown> | undefined) ?? {};
  const moved: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(old)) {
    const m = /^tab:(\d+)$/.exec(k);
    if (!m) moved[k] = v; else if (Number(m[1]) < i) moved[k] = v; else if (Number(m[1]) > i) moved[`tab:${Number(m[1]) - 1}`] = v;
  }
  if (Object.keys(moved).length) item.actions = moved; else delete item.actions;
  return next;
}
