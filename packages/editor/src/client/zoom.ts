import type { Size } from "../../../screen2app/src/core/flow-model.ts";
import type { Model } from "../../../screen2app/src/core/model.ts";
import { largeFrame } from "../ops/layouts.ts";
import type { Design } from "../ops/types.ts";
import { viewPlan } from "./sizes.ts";

export const MIN_ZOOM = 0.2;
export const MAX_ZOOM = 2;
/** room above the first screen for its name, in design units (the name itself is drawn at a fixed screen size) */
export const TOP = 72;
const SIDE = 40;

/** the size of the whole drawing: every screen as it is drawn at the size being edited, every Large layout, plus room for the names and a margin */
export function extent(model: Model, design: Design, size: Size = "phone"): { w: number; h: number } {
  const plan = viewPlan(model, design, size);
  const boxes = [...plan.values()].map((p) => ({ x: p.x, y: p.y, w: p.w, h: p.h }));
  for (const s of model.screens) {
    const lf = s.large ? largeFrame(design, s.id) : undefined;
    if (s.large && lf) boxes.push({ x: lf.x, y: lf.y, w: s.large.w, h: s.large.h });
  }
  const reach = (axis: "x" | "y", size2: "w" | "h", pad: number) => Math.max(0, ...boxes.map((b) => b[axis] + b[size2])) + pad;
  return { w: reach("x", "w", SIDE * 2), h: reach("y", "h", TOP + SIDE) };
}

/** the largest zoom (never above 100%) at which the whole drawing fits the space, rounded to a percent */
export function fitZoom(space: { w: number; h: number }, content: { w: number; h: number }): number {
  if (space.w <= 0 || space.h <= 0 || content.w <= 0 || content.h <= 0) return 0.6;
  const z = Math.min(space.w / content.w, space.h / content.h, 1);
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.floor(z * 100) / 100));
}
