import type { Model } from "../../../screen2app/src/core/model.ts";
import { largeFrame } from "../ops/layouts.ts";
import type { Design } from "../ops/types.ts";

export const MIN_ZOOM = 0.2;
export const MAX_ZOOM = 2;
/** room above the first screen for its name, in design units (the name itself is drawn at a fixed screen size) */
export const TOP = 72;
const SIDE = 40;

/** the size of the whole drawing: every layout of every screen at its stored position, plus room for the names and a margin */
export function extent(model: Model, design: Design): { w: number; h: number } {
  const boxes = model.screens.flatMap((s) => {
    const lf = s.large ? largeFrame(design, s.id) : undefined;
    return [{ f: design.frames.find((f) => f.id === s.id), w: s.w, h: s.h }, ...(s.large && lf ? [{ f: lf, w: s.large.w, h: s.large.h }] : [])];
  });
  const reach = (axis: "x" | "y", size: "w" | "h", pad: number) => Math.max(0, ...boxes.map((b) => (b.f?.[axis] ?? 0) + b[size])) + pad;
  return { w: reach("x", "w", SIDE * 2), h: reach("y", "h", TOP + SIDE) };
}

/** the largest zoom (never above 100%) at which the whole drawing fits the space, rounded to a percent */
export function fitZoom(space: { w: number; h: number }, content: { w: number; h: number }): number {
  if (space.w <= 0 || space.h <= 0 || content.w <= 0 || content.h <= 0) return 0.6;
  const z = Math.min(space.w / content.w, space.h / content.h, 1);
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.floor(z * 100) / 100));
}
