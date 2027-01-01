// A part's own list of items: the destinations of a navigation bar, the tabs of a tab row, the icons of a toolbar,
// the options of a select, the sections of an accordion.
import { clone, locate } from "./find.ts";
import type { Design, Item } from "./types.ts";

export type Entry = { label: string; icon: string | null; text?: string };
type Kind = { icons: boolean; body: boolean; min: number; noun: string; one: string; start: Entry[] };

const nav = (noun: string): Kind => ({ icons: true, body: false, min: 1, noun, one: "Item", start: [{ label: "Home", icon: "home" }, { label: "Search", icon: "search" }, { label: "Profile", icon: "person" }] });

/** the kinds that hold a list: whether each entry has an icon or a body, the fewest entries it may keep, and what a new one starts with */
export const LISTED: Record<string, Kind> = {
  bottomNav: nav("Destinations"), navRail: nav("Destinations"),
  toolbar: { ...nav("Actions"), start: [{ label: "Add", icon: "add" }, { label: "Share", icon: "share" }, { label: "More", icon: "more_vert" }] },
  tabs: { icons: false, body: false, min: 1, noun: "Tabs", one: "Tab", start: [{ label: "One", icon: null }, { label: "Two", icon: null }, { label: "Three", icon: null }] },
  select: { icons: false, body: false, min: 1, noun: "Options", one: "Option", start: [{ label: "Option 1", icon: null }, { label: "Option 2", icon: null }, { label: "Option 3", icon: null }] },
  menu: { ...nav("Entries"), one: "Entry", start: [{ label: "Edit", icon: "edit" }, { label: "Share", icon: "share" }, { label: "Delete", icon: "delete" }] },
  sheet: { ...nav("Actions"), start: [{ label: "Share", icon: "share" }, { label: "Copy link", icon: "link" }, { label: "Delete", icon: "delete" }] },
  accordion: { icons: false, body: true, min: 1, noun: "Sections", one: "Section", start: [1, 2, 3].map((n) => ({ label: `Section ${n}`, icon: null, text: "Details go here." })) },
};

export const entriesOf = (item: Item): Entry[] => ((item.tabs as Entry[] | undefined) ?? []).map((t) => ({ label: t.label ?? "", icon: t.icon ?? null, ...(typeof t.text === "string" ? { text: t.text } : {}) }));

/** the list and selection a new part of this kind starts with (nothing for a kind with no list) */
export const startOf = (kind: string): Partial<Item> => (LISTED[kind] ? { tabs: clone(LISTED[kind].start), ...(kind === "accordion" || kind === "menu" || kind === "sheet" ? {} : { selected: 0 }) } : {});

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
  edit(d, id, (item, l) => { const k = LISTED[item.kind]; return [...l, { label: `${k.one} ${l.length + 1}`, icon: k.icons ? "star" : null, ...(k.body ? { text: "Details go here." } : {}) }]; });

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
