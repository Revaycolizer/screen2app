// Screen frame and part placement. Horizontal positions are % of the design width, so a
// viewport narrower than the design scales across instead of overflowing.
import type { ReactNode } from "react";
import { c, font } from "./kit.ts";

export type ScreenProps = { id: string; bg: string; /** design width in dp: 412 for a phone, more for a Large layout */ width?: number; height: number; length: number; label: string; children?: ReactNode };

export function Screen({ id, bg, width = 412, height, length, label, children }: ScreenProps) {
  return (
    <main
      data-screen={id}
      aria-label={label}
      style={{
        position: "relative", width: `min(${width}px, 100%)`, height, margin: "0 auto",
        overflowX: "hidden", overflowY: length > height ? "auto" : "hidden",
        background: c(bg), color: c("onSurface"), fontFamily: font, boxSizing: "border-box",
        ["--screen-h" as string]: `${height}px`,
      }}
    >
      <div style={{ position: "relative", height: length, width: "100%" }}>{children}</div>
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
  /** draw above later siblings (dialogs, sheets) */
  layer?: number;
  children?: ReactNode;
};

const pct = (v: number, of: number) => `${Math.round((v / of) * 100000) / 1000}%`;

export function Place({ id, frameW, x, y, w, axis, right, layer, children }: PlaceProps) {
  const full = w !== undefined && w >= frameW - 1;
  const horizontal = right && w !== undefined
    ? { right: pct(frameW - x - w, frameW) }
    : { left: full ? 0 : pct(x, frameW) };
  return (
    <div
      data-group={id}
      style={{
        position: "absolute", top: y, ...horizontal,
        width: full ? "100%" : w !== undefined ? pct(w, frameW) : undefined,
        display: "flex", flexDirection: axis === "y" ? "column" : "row", gap: 3,
        zIndex: layer, ["--place-y" as string]: `${y}px`,
      }}
    >
      {children}
    </div>
  );
}
