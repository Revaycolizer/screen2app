import { clone, uniqueId } from "./find.ts";
import { screenFrames } from "./layouts.ts";
import type { Design } from "./types.ts";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "screen";

/** a new empty screen to the right of the last one, on the same row; `pitch` is a screen's width plus the gap */
export function addScreen(d: Design, name: string, pitch = 492): { design: Design; id: string } {
  const next = clone(d);
  const id = uniqueId(next, slug(name));
  const last = screenFrames(next).reduce((a, f) => (f.x > a.x ? f : a), screenFrames(next)[0] ?? { x: -pitch, y: 0 });
  next.frames.push({ id, name, x: last.x + pitch, y: last.y, note: "" });
  return { design: next, id };
}

/** change a screen's name or note */
export function setScreen(d: Design, id: string, patch: { name?: string; note?: string }): Design {
  const next = clone(d);
  const f = next.frames.find((x) => x.id === id);
  if (!f) throw new Error(`no screen "${id}"`);
  Object.assign(f, patch);
  return next;
}

/**
 * remove a screen with the parts drawn on it (`owned` is the ids of those parts, taken from what the generator
 * understood), and drop taps that led to it so nothing points at a screen that is gone
 */
export function removeScreen(d: Design, id: string, owned: ReadonlySet<string>): Design {
  if (!d.frames.some((f) => f.id === id)) throw new Error(`no screen "${id}"`);
  if (screenFrames(d).length < 2) throw new Error("a design needs at least one screen");
  const next = clone(d);
  next.frames = next.frames.filter((f) => f.id !== id && f.of !== id); // its Large layout goes with it
  next.groups = next.groups.filter((g) => !g.items.some((i) => owned.has(i.id)));
  for (const item of next.groups.flatMap((g) => g.items)) {
    const to = (a: unknown) => (a as { to?: unknown } | null)?.to === id;
    if (to(item.action)) delete item.action;
    const slots = item.actions as Record<string, unknown> | undefined;
    if (slots && typeof slots === "object") {
      for (const k of Object.keys(slots)) if (to(slots[k])) delete slots[k];
      if (!Object.keys(slots).length) delete item.actions;
    }
  }
  return next;
}
