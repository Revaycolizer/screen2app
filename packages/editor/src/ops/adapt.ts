import type { Frame, Group } from "./types.ts";

/** width of a navigation rail, dp */
export const RAIL = 96;
/** width of the content column beside it, dp */
export const COLUMN = 640;
/** height of a bar on a large layout: the phone's 24 dp status area is dropped */
const BAR = 64;
/** kinds that span the screen by default: in a Large layout they are given the room beside the rail */
export const WIDE = new Set(["topAppBar", "bottomNav", "tabs"]);
/** kinds that are a column wide by default (380 on a phone): in a Large layout they get the column width */
const STRETCH = new Set(["listItem", "card", "searchBar", "textField", "select", "datePicker", "timePicker", "accordion", "menu", "popover", "sheet", "slider", "divider", "linearProgress"]);

const num = (v: unknown, d: number) => (typeof v === "number" ? v : d);

/**
 * move a copy `c` of a Phone group `g` into a Large frame: the bottom bar becomes a rail down the left edge, bars
 * span the room beside it, lists, tabs and forms share one centred column, and a floating button goes to the corner
 */
export function adapt(c: Group, g: Group, base: Frame, frame: Frame, rail: boolean): void {
  const W = num(frame.w, 1280), H = num(frame.h, 800);
  const left = rail ? RAIL : 0;
  const room = W - left;
  const col = Math.min(COLUMN, room - 64);
  const colX = frame.x + left + Math.round((room - col) / 2);
  const top = g.y - base.y; // where the group sat on the phone
  const kind = g.items.length === 1 ? g.items[0].kind : "";
  const item = c.items[0];
  c.y = frame.y + (top >= 88 ? top - (88 - BAR) : top); // content moves up with the shorter bar
  if (kind === "bottomNav" && rail) {
    Object.assign(c, { x: frame.x, y: frame.y });
    Object.assign(item, { kind: "navRail", size2: H });
    delete item.size;
  } else if (kind === "topAppBar") {
    c.x = frame.x + left; item.size = room; item.size2 = BAR;
    if (rail && item.icon === "menu") item.icon = null; // the rail is the menu
  } else if (kind === "tabs") {
    c.x = colX; item.size = col;
  } else if (kind === "fab") {
    const s = num(item.size, 56);
    c.x = frame.x + W - 24 - s; c.y = frame.y + H - 24 - s;
  } else {
    c.x = colX + (g.x - base.x - 16);
    if (g.axis === "y") for (const it of c.items) if (STRETCH.has(it.kind) && it.size == null) it.size = col;
  }
}
