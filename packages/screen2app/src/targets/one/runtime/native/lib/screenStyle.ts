// Frame style of a screen. The web keeps the fixed design width, centred. On the phone the frame
// fills the width and its padding keeps content clear of the status bar and navigation bar.
export type Fill = { windowH: number; insetTop: number };

/** Bottom padding the navigation bar already adds to a bottom bar, dp. */
const navPadding = 24;

type Win = { length: number; height: number; windowH: number; insetTop: number };

/** True when the screen fills the window: it does not scroll and the room below the status bar (equal counts) holds the design. */
export const fillsWindow = (a: Win) => a.windowH > 0 && a.length <= a.height && a.windowH - a.insetTop >= a.length;

/** Inner height of a screen that fits the design: the window below the status bar, else the design length. */
export const fillHeight = (a: Win): number => (fillsWindow(a) ? a.windowH - a.insetTop : a.length);

/** Distance from the bottom edge: the design distance plus whatever inset exceeds the bar's own padding. */
export const bottomFor = (d: number, insetBottom: number) => d + Math.max(0, insetBottom - navPadding);

/** Vertical placement of a part: from the top, or from the bottom when it is anchored on the phone. */
export function placeStyle(web: boolean, y: number, bottom: number | undefined, insetBottom: number, fits = true) {
  return web || bottom === undefined ? { top: y } : { bottom: bottomFor(bottom, fits ? insetBottom : 0) };
}

export function screenStyle(web: boolean, height: number, length: number, bg: string, fill?: Fill) {
  const overflowY = length > height ? "auto" : "hidden";
  if (web) {
    return { position: "relative", width: "min(412px, 100%)", height, margin: "0 auto", overflowX: "hidden", overflowY, background: bg } as const;
  }
  const tall = fill !== undefined && fill.windowH > 0;
  const fits = tall && fillsWindow({ length, height, ...fill });
  return {
    position: "relative", width: "100%", minHeight: tall ? fill.windowH : height,
    paddingTop: "env(safe-area-inset-top)", paddingBottom: fits ? 0 : "env(safe-area-inset-bottom)",
    overflowX: "hidden", overflowY, background: bg,
  } as const;
}
