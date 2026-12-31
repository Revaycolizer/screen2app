import { clone, uniqueId } from "./find.ts";
import type { Design, Frame } from "./types.ts";

/** the size of a new Large layout, dp */
export const LARGE = { w: 1280, h: 800 };
/** kinds that span the screen by default: in a Large layout they are given the layout's width */
export const WIDE = new Set(["topAppBar", "bottomNav", "tabs"]);

export const isLargeFrame = (f: Frame) => typeof f.of === "string";
export const largeFrame = (d: Design, screenId: string): Frame | undefined => d.frames.find((f) => f.of === screenId);
/** the frames that are screens (a Large layout is not one) */
export const screenFrames = (d: Design): Frame[] => d.frames.filter((f) => !isLargeFrame(f));

/**
 * a Large layout under its screen: empty, or a copy of the Phone layout to start from
 * (`owned` is the ids of the parts drawn on the phone, `width` the phone's width)
 */
export function addLarge(d: Design, screenId: string, copy?: { owned: ReadonlySet<string>; width: number }): { design: Design; id: string } {
  const next = clone(d);
  const base = screenFrames(next).find((f) => f.id === screenId);
  if (!base) throw new Error(`no screen "${screenId}"`);
  if (largeFrame(next, screenId)) throw new Error(`screen "${screenId}" already has a large layout`);
  const baseH = typeof base.h === "number" ? base.h : 892;
  const id = uniqueId(next, `${screenId}-large`);
  const frame: Frame = { id, name: `${base.name} (large)`, of: screenId, size: "large", x: base.x, y: base.y + baseH + 160, w: LARGE.w, h: copy ? Math.max(LARGE.h, baseH) : LARGE.h };
  next.frames.push(frame);
  if (!copy) return { design: next, id };
  const dx = frame.x - base.x + Math.round((LARGE.w - copy.width) / 2);
  const dy = frame.y - base.y;
  for (const g of next.groups.filter((x) => x.items.some((i) => copy.owned.has(i.id)))) {
    const c = clone(g);
    const wide = c.items.length === 1 && WIDE.has(c.items[0].kind);
    c.id = uniqueId(next, `${g.id}-large`);
    c.x = wide ? frame.x : g.x + dx;
    c.y = g.y + dy;
    for (const it of c.items) {
      it.id = uniqueId(next, `${it.id}-large`);
      delete it["x-validate"]; // a Large layout cannot hold validated fields
      if (wide) it.size = LARGE.w;
    }
    next.groups.push(c);
  }
  return { design: next, id };
}

/** remove a screen's Large layout and the parts drawn on it (`owned`: their ids) */
export function removeLarge(d: Design, screenId: string, owned: ReadonlySet<string>): Design {
  const f = largeFrame(d, screenId);
  if (!f) throw new Error(`screen "${screenId}" has no large layout`);
  const next = clone(d);
  next.frames = next.frames.filter((x) => x.id !== f.id);
  next.groups = next.groups.filter((g) => !g.items.some((i) => owned.has(i.id)));
  return next;
}

/** change the size of a Large layout */
export function setLarge(d: Design, screenId: string, patch: { w?: number; h?: number }): Design {
  const next = clone(d);
  const f = largeFrame(next, screenId);
  if (!f) throw new Error(`screen "${screenId}" has no large layout`);
  for (const [k, v] of Object.entries(patch)) if (typeof v === "number" && Number.isFinite(v) && v > 0) f[k] = Math.round(v);
  return next;
}
