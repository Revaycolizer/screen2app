// Screen frame and part placement. Horizontal positions are % of the design width, so a
// viewport narrower than the design scales across instead of overflowing.
import type { ReactNode } from "react";
import { c, font } from "./kit.ts";

export type ScreenProps = { id: string; bg: string; /** design width in dp: 412 for a phone, more for a Large layout */ width?: number; /** grow to the window (a Large layout in the generated app) */ fill?: boolean; height: number; length: number; label: string; children?: ReactNode };

export function Screen({ id, bg, width = 412, fill, height, length, label, children }: ScreenProps) {
  const tall = fill ? `max(${height}px, 100dvh)` : `${height}px`;
  return (
    <main
      data-screen={id}
      aria-label={label}
      style={{
        position: "relative", width: fill ? "100%" : `min(${width}px, 100%)`, height: fill ? tall : height, margin: "0 auto",
        overflowX: "hidden", overflowY: length > height ? "auto" : "hidden",
        background: c(bg), color: c("onSurface"), fontFamily: font, boxSizing: "border-box",
        ["--screen-h" as string]: tall,
      }}
    >
      <div style={{ position: "relative", height: fill ? `max(${length}px, 100%)` : length, width: "100%" }}>{children}</div>
    </main>
  );
}

export type PlaceProps = {
  id: string;
  /** design width of the screen, dp */
  frameW: number;
  x: number;
  y: number;
  /** fixed width in dp, or omitted for content-sized runs */
  w?: number;
  axis: "x" | "y";
  /** right-anchored parts (FABs) keep their distance from the right edge */
  right?: boolean;
  /** stretch to the bottom edge of the screen (a navigation rail) */
  fill?: boolean;
  /** distance from the bottom edge, dp: replaces `y` (a floating button of a layout that grows with the window) */
  bottom?: number;
  /** draw above later siblings (dialogs, sheets) */
  layer?: number;
  children?: ReactNode;
};

const pct = (v: number, of: number) => `${Math.round((v / of) * 100000) / 1000}%`;

export function Place({ id, frameW, x, y, w, axis, right, fill, bottom, layer, children }: PlaceProps) {
  const full = w !== undefined && w >= frameW - 1;
  const horizontal = right && w !== undefined
    ? { right: pct(frameW - x - w, frameW) }
    : { left: full ? 0 : pct(x, frameW) };
  return (
    <div
      data-group={id}
      style={{
        position: "absolute", ...(bottom !== undefined ? { bottom } : { top: y }), ...(fill ? { bottom: 0 } : {}), ...horizontal,
        width: full ? "100%" : w !== undefined ? pct(w, frameW) : undefined,
        display: "flex", flexDirection: axis === "y" ? "column" : "row", gap: 3,
        zIndex: layer, ["--place-y" as string]: `${y}px`,
      }}
    >
      {children}
    </div>
  );
}
