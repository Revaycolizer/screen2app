// Design theme -> neutral theme model: light and dark palettes by the Canvas rule.
import { paletteOf, ROLES, type Palette } from "../theme/scheme.ts";
import type { Contrast } from "../theme/tones.ts";
import type { ThemeModel } from "./model.ts";

const pick = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T =>
  (allowed as readonly unknown[]).includes(v) ? (v as T) : fallback;

/** only the color roles, in the fixed ROLES order (deterministic output) */
const roles = (p: Palette): Palette => Object.fromEntries(ROLES.map((r) => [r, p[r]]));

export function themeOf(doc: { paletteKey?: string; customPalette?: Palette; theme?: Record<string, unknown> }): ThemeModel {
  const t = doc.theme ?? {};
  const contrast = pick<Contrast>(t.contrast, ["standard", "medium", "high"], "standard");
  const both = t.bothModes === true;
  const dark = t.dark === true;
  const base = { paletteKey: doc.paletteKey ?? "purple", customPalette: doc.customPalette, contrast };
  return {
    modes: both ? "both" : dark ? "dark" : "light",
    light: roles(paletteOf({ ...base, dark: false })),
    dark: roles(paletteOf({ ...base, dark: true })),
    contrast,
    shape: pick(t.shape, ["square", "rounded", "full"] as const, "rounded"),
    font: pick(t.font, ["roboto", "robotoFlex", "robotoSerif", "system"] as const, "roboto"),
    motion: pick(t.motion, ["standard", "expressive"] as const, "standard"),
    emphasized: t.emphasized === true,
  };
}
