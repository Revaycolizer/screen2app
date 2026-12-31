import type { Frame, Group } from "./types.ts";

/** width of a navigation rail, and of the content column beside it, dp */
export const RAIL = 96;
export const COLUMN = 640;
/** kinds that span the screen by default: in a Large layout they are given the room beside the rail */
export const WIDE = new Set(["topAppBar", "bottomNav", "tabs"]);
/** kinds that are a column wide by default (380 on a phone): in a Large layout they get the column width */
const STRETCH = new Set(["listItem", "card", "searchBar", "textField", "select", "slider", "divider", "linearProgress"]);

const only = (g: Group, ...kinds: string[]) => g.items.length === 1 && kinds.includes(g.items[0].kind);

/**
 * move a copy `c` of a Phone group `g` into a Large frame: the bottom bar becomes a rail down the left edge,
 * bars span the room beside it, lists and forms get a column, and a floating button goes to the right edge
 */
export function adapt(c: Group, g: Group, base: Frame, frame: Frame, rail: boolean): void {
  const W = typeof frame.w === "number" ? frame.w : 1280;
  const left = rail ? RAIL : 0;
  const room = W - left;
  c.y = g.y + frame.y - base.y;
  if (only(g, "bottomNav") && rail) {
    c.x = frame.x; c.y = frame.y;
    Object.assign(c.items[0], { kind: "navRail", size: undefined, size2: typeof frame.h === "number" ? frame.h : 800 });
    delete c.items[0].size;
  } else if (WIDE.has(g.items[0]?.kind) && g.items.length === 1) {
    c.x = frame.x + left; c.items[0].size = room;
  } else if (only(g, "fab")) {
    c.x = frame.x + W - 24 - (typeof c.items[0].size === "number" ? c.items[0].size : 56);
  } else {
    const col = Math.min(COLUMN, room - 64);
    c.x = frame.x + left + Math.round((room - col) / 2) + (g.x - base.x - 16);
    if (g.axis === "y") for (const it of c.items) if (STRETCH.has(it.kind) && it.size == null) it.size = col;
  }
}
