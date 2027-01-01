import type { Breakpoints, Size } from "../../../screen2app/src/core/flow-model.ts";
import type { Model } from "../../../screen2app/src/core/model.ts";
import type { Design } from "../ops/types.ts";

export const SIZE_LABEL: Record<Size, string> = { phone: "Phone", tablet: "Tablet", desktop: "Desktop" };

/** the window width a size is drawn at: a phone, midway between the breakpoints, a desktop at least 1280 wide */
export const widthOf = (size: Size, bp: Breakpoints): number =>
  size === "phone" ? Math.min(412, bp.tablet - 1) : size === "tablet" ? Math.round((bp.tablet + bp.desktop) / 2) : Math.max(1280, bp.desktop);

export type Spot = { x: number; y: number; w: number; h: number };
const GAP = 80;

/**
 * where every screen is drawn at a size: a screen of containers takes the width of that size, the rest stay phones.
 * Positions come from the file; a screen that has grown pushes the ones after it right, so frames never overlap.
 */
export function viewPlan(model: Model, design: Design, size: Size): Map<string, Spot> {
  const plan = new Map<string, Spot>();
  let end = -Infinity;
  const rows = model.screens.flatMap((s) => { const f = design.frames.find((x) => x.id === s.id); return f ? [{ s, f }] : []; });
  for (const { s, f } of rows.sort((a, b) => a.f.x - b.f.x)) {
    const w = s.flow ? widthOf(size, s.flow.breakpoints) : s.w;
    const h = s.flow ? (typeof f.h === "number" ? f.h : size === "phone" ? 892 : 800) : s.h;
    const x = Math.max(f.x, end + GAP);
    plan.set(s.id, { x, y: f.y, w, h });
    end = x + w;
  }
  return plan;
}
