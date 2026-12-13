// Android: literal shadow colours (the theme shadow role is constant black), a longhand outline, and the theme font on buttons (they have no parent face).
// Shared styling helpers for the UI kit. Colors come only from theme variables (--md-<role>),
// corner sizes scale with --md-shape, so any design's theme file restyles every component.
import type { ReactNode } from "react";

export const c = (role: string): string => `var(--md-${role})`;
export const r = (dp: number): string => `calc(var(--md-shape) * ${dp}px)`;
export const font = "var(--md-font)";

/** the stable part id on every element, for merges, tests and audits */
export const tag = (part: string) => ({ "data-part": part, "data-testid": part });

export type PartProps = { part: string };
export type Press = (() => void) | undefined;
export type Kids = { children?: ReactNode };

/** where a part sits in a connected run: its outer corners round fully, inner ones less */
export type RunPos = "single" | "first" | "middle" | "last";
export function runRadius(pos: RunPos, axis: "x" | "y", outer: number, inner: number): string {
  const o = r(outer);
  const i = r(inner);
  if (pos === "single") return o;
  const first = pos === "first";
  const last = pos === "last";
  if (axis === "x") return `${first ? o : i} ${last ? o : i} ${last ? o : i} ${first ? o : i}`;
  return `${first ? o : i} ${first ? o : i} ${last ? o : i} ${last ? o : i}`;
}

/** the run position of item `i` of `n` */
export const runPosOf = (i: number, n: number): RunPos => (n <= 1 ? "single" : i === 0 ? "first" : i === n - 1 ? "last" : "middle");

/** Canvas variant colors (lib/tokens.ts variantStyle), as theme variables */
export function variantStyle(v: string): { background: string; color: string } & Record<string, string | number> {
  switch (v) {
    case "tonal": return { background: c("secondaryContainer"), color: c("onSecondaryContainer"), border: "none" };
    case "elevated": return { background: c("surfaceContainerLow"), color: c("primary"), border: "none" };
    case "outlined": return { background: "transparent", color: c("primary"), ...(process.env.ONE_PLATFORM === "web" ? { border: `1px solid ${c("outline")}` } : { borderWidth: 1, borderStyle: "solid", borderColor: c("outline") }) };
    case "text": return { background: "transparent", color: c("primary"), border: "none" };
    default: return { background: c("primary"), color: c("onPrimary"), border: "none" };
  }
}

/** shadows use the theme's shadow role (M3 `shadow`), mixed to the given strength */
const ink = (pct: number) => (process.env.ONE_PLATFORM === "web" ? `color-mix(in srgb, var(--md-shadow) ${pct}%, transparent)` : `rgb(0 0 0 / ${pct}%)`);
export const shadow = {
  low: `0 1px 3px ${ink(20)}, 0 2px 6px ${ink(10)}`,
  fab: `0 3px 8px ${ink(18)}, 0 1px 3px ${ink(12)}`,
  high: `0 8px 24px ${ink(18)}, 0 2px 6px ${ink(10)}`,
};

export const ellipsis = { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } as const;

/** a readable name for an icon-only control: "shopping_cart" -> "shopping cart" */
export const iconName = (icon: string | null | undefined): string => (icon ?? "").replace(/_/g, " ");

export const resetButton = {
  get fontFamily() { return process.env.ONE_PLATFORM === "web" ? "inherit" : font; },
  margin: 0,
  cursor: "pointer",
  boxSizing: "border-box",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
} as const;
