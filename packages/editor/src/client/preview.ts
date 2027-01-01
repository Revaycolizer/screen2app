// What Preview shows: one screen, at the size picked, as large as the room allows.
import type { Size } from "../../../screen2app/src/core/flow-model.ts";
import type { Model, Screen } from "../../../screen2app/src/core/model.ts";
import type { Design } from "../ops/types.ts";
import { SIZE_LABEL, viewPlan, type Spot } from "./sizes.ts";

export type View = "phone" | "tablet" | "desktop" | "large";
export type Choice = { id: View; label: string; hint: string };

/** the ways this screen can be previewed: a screen of containers at three sizes, one with a Large layout at two, any other at one */
export function choices(s: Screen | undefined): Choice[] {
  if (s?.flow) return (["phone", "tablet", "desktop"] as Size[]).map((z) => ({ id: z, label: SIZE_LABEL[z], hint: `A window ${z === "phone" ? "below" : "from"} ${z === "phone" ? s.flow!.breakpoints.tablet : s.flow!.breakpoints[z]} px wide` }));
  if (s?.large) return [{ id: "phone", label: "Phone", hint: "A window below 768 px wide" }, { id: "large", label: "Large", hint: "A window 768 px wide or more" }];
  return [{ id: "phone", label: "Phone", hint: "This screen has one layout: a phone" }];
}

/** the choice that is showing now, from the editor's size and layout */
export const current = (s: Screen | undefined, size: Size, layout: "phone" | "large"): View => (s?.flow ? size : s?.large && layout === "large" ? "large" : "phone");

/** the drawing area of the screen at the chosen view: its size in px */
export function spotOf(model: Model, design: Design, s: Screen, size: Size, layout: "phone" | "large"): Spot {
  if (s.flow) return viewPlan(model, design, size).get(s.id) ?? { x: 0, y: 0, w: s.w, h: s.h };
  const l = layout === "large" && s.large ? s.large : s;
  return { x: 0, y: 0, w: l.w, h: l.h };
}

const MARGIN = 32;
/** the zoom that makes the screen as large as fits (never above 100%, so it is drawn at true size when there is room) */
export function previewZoom(space: { w: number; h: number }, spot: { w: number; h: number }): number {
  if (space.w <= 0 || space.h <= 0 || spot.w <= 0 || spot.h <= 0) return 0.5;
  return Math.max(0.1, Math.min(1, (space.w - MARGIN) / spot.w, (space.h - MARGIN) / spot.h));
}

export type Pick = Choice & { /** a phone-only screen: this size needs the screen to be made responsive first */ locked?: boolean };

/** the sizes to design a screen at, for the switch in the top bar: a phone-only screen lists the other sizes as locked */
export function designChoices(s: Screen | undefined): Pick[] {
  if (s?.flow || s?.large) return choices(s);
  const [phone] = choices(s);
  return [phone, { id: "tablet", label: "Tablet", hint: "Make this screen responsive to design it for tablets", locked: true }, { id: "desktop", label: "Desktop", hint: "Make this screen responsive to design it for desktops", locked: true }];
}
