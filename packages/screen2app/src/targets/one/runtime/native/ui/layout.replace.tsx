// Android: the frame fills the phone width and clears the system bars; part placement is unchanged.
// Screen frame and part placement. Horizontal positions are % of the design width, so a
// viewport narrower than the design scales across instead of overflowing.
import { createContext, useContext, type ReactNode } from "react";
import { c, font } from "./kit.ts"; import { anchors } from "../native/anchors.ts";
import { useFrame } from "../native/frame.ts"; import { fillHeight, fillsWindow, placeStyle, screenStyle } from "../native/screenStyle.ts";

export type ScreenProps = { id: string; bg: string; /** design width in dp (a Large layout); the Android frame fills the window either way */ width?: number; fill?: boolean; height: number; length: number; label: string; children?: ReactNode };

const Fits = createContext(true);

export function Screen({ id, bg, height, length, label, children }: ScreenProps) {
  const frame = useFrame(), web = process.env.ONE_PLATFORM === "web";
  const fill = { windowH: frame.windowH, insetTop: frame.top };
  const fits = fillsWindow({ length, height, ...fill });
  return (
    <Fits.Provider value={fits}>
    <main
      data-screen={id}
      aria-label={label}
      style={{
        ...screenStyle(web, height, length, c(bg), fill),
        color: c("onSurface"), fontFamily: font,
        boxSizing: "border-box",
        ["--screen-h" as string]: `${height}px`,
      }}
    >
      <div style={{ position: "relative", height: web ? length : fillHeight({ length, height, ...fill }), width: "100%" }}>{children}</div>
    </main>
    </Fits.Provider>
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
  /** distance from the bottom edge, dp (the Android frame pins floating buttons itself) */
  bottom?: number;
  /** draw above later siblings (dialogs, sheets) */
  layer?: number;
  children?: ReactNode;
};

const pct = (v: number, of: number) => `${Math.round((v / of) * 100000) / 1000}%`;

export function Place({ id, frameW, x, y, w, axis, right, fill, layer, children }: PlaceProps) {
  const frame = useFrame(), web = process.env.ONE_PLATFORM === "web", fits = useContext(Fits);
  const d = web ? undefined : anchors[id];
  const full = w !== undefined && w >= frameW - 1;
  const horizontal = right && w !== undefined
    ? { right: pct(frameW - x - w, frameW) }
    : { left: full ? 0 : pct(x, frameW) };
  return (
    <div
      data-group={id}
      style={{
        position: "absolute", ...placeStyle(web, y, d, frame.bottom, fits), ...(fill ? { bottom: 0 } : {}), ...horizontal,
        width: full ? "100%" : w !== undefined ? pct(w, frameW) : undefined,
        display: "flex", flexDirection: axis === "y" ? "column" : "row", gap: 3,
        zIndex: layer, ["--place-y" as string]: `${y}px`,
      }}
    >
      {children}
    </div>
  );
}
