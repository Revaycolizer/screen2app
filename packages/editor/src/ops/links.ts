// A part's links: where a press goes. `action` is the whole part's, `icon`/`icon2` a top bar's, `tab:N` one navigation item's.
import { clone, locate } from "./find.ts";
import { screenFrames } from "./layouts.ts";
import type { Design, Item } from "./types.ts";

export const TRANSITIONS = ["slide", "fade", "expand", "none"];
/** `to` is a screen id, "back", or "open:<part id>" for a dialog, menu, popover or sheet that the press opens (stored as `{ open }`) */
export type Link = { to: string; transition: string };
export const OPEN = "open:";
export type Slot = { key: string; label: string };

const PRESS = new Set(["listItem", "button", "iconButton", "fab", "extendedFab", "chip", "card", "dialog"]);
const TABBED = new Set(["bottomNav", "navRail", "toolbar", "menu", "sheet"]);

/** the places a part of this kind can send a press, with a name for each (what parts.ts of the generator reads) */
export function slotsOf(item: Item): Slot[] {
  if (PRESS.has(item.kind)) return [{ key: "action", label: "On press" }];
  if (item.kind === "topAppBar") return [{ key: "icon", label: "First icon" }, { key: "icon2", label: "Second icon" }];
  if (TABBED.has(item.kind)) return ((item.tabs as { label: string }[] | undefined) ?? []).map((t, i) => ({ key: `tab:${i}`, label: t.label || `Item ${i + 1}` }));
  return [];
}

export const linkAt = (item: Item, key: string): Link | null => {
  const raw = (key === "action" ? item.action : (item.actions as Record<string, unknown> | undefined)?.[key]) as (Partial<Link> & { open?: string }) | undefined;
  if (raw && typeof raw.open === "string") return { to: OPEN + raw.open, transition: "none" };
  return raw && typeof raw.to === "string" ? { to: raw.to, transition: raw.transition ?? (key.startsWith("tab:") ? "fade" : "slide") } : null;
};

/** every place a link may lead: a screen of the design, or back */
export const targets = (d: Design): { id: string; name: string }[] => [...screenFrames(d).map((f) => ({ id: f.id, name: f.name })), { id: "back", name: "Back" }];

const OPENABLE = new Set(["dialog", "menu", "popover", "sheet"]);
/** the parts of the design a press can open, named by kind and label */
export const openables = (d: Design): { id: string; name: string }[] =>
  d.groups.flatMap((g) => g.items).filter((i) => OPENABLE.has(i.kind)).map((i) => ({ id: OPEN + i.id, name: `Open ${i.kind}${i.label ? `: ${i.label}` : ""}` }));

const stored = (l: Link): Record<string, unknown> => (l.to.startsWith(OPEN) ? { open: l.to.slice(OPEN.length) } : { ...l });

/** point one slot of a part at a screen, back, or a part to open (or remove the link with `null`) */
export function setLink(d: Design, id: string, key: string, link: Link | null): Design {
  const next = clone(d);
  const f = locate(next, id);
  if (!f) throw new Error(`no item "${id}"`);
  if (!slotsOf(f.item).some((s) => s.key === key)) throw new Error(`a ${f.item.kind} has no "${key}" link`);
  if (link) {
    if (![...targets(next), ...openables(next)].some((t) => t.id === link.to)) throw new Error(`no screen "${link.to}"`);
    if (!TRANSITIONS.includes(link.transition)) throw new Error(`unknown transition "${link.transition}"`);
  }
  const value = link ? stored(link) : null;
  if (key === "action") {
    if (value) f.item.action = value as Item["action"]; else delete f.item.action;
    return next;
  }
  const actions: Record<string, unknown> = { ...((f.item.actions as Record<string, unknown> | undefined) ?? {}) };
  if (value) actions[key] = value; else delete actions[key];
  if (Object.keys(actions).length) f.item.actions = actions; else delete f.item.actions;
  return next;
}
