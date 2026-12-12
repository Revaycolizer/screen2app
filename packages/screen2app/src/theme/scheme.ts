/* Seed -> Material 3 scheme and the Canvas's paletteOf rule, ported from MIT-licensed code (see THIRD_PARTY_LICENSES). */
import { hexToRgb, labToLch, rgbToHex, rgbToLab, tone } from "./color.ts";
import { ERROR_DARK, ERROR_LIGHT, tonesFor, type Contrast } from "./tones.ts";
import presets from "./presets.json" with { type: "json" };

export type Palette = Record<string, string>;
export type SchemeOptions = { dark?: boolean; contrast?: Contrast; keepChroma?: boolean };

/** the 25 color roles every theme emits, in a fixed order (deterministic output) */
export const ROLES = [
  "primary", "onPrimary", "primaryContainer", "onPrimaryContainer", "inversePrimary",
  "secondary", "secondaryContainer", "onSecondaryContainer", "tertiaryContainer", "onTertiaryContainer",
  "surface", "surfaceContainerLow", "surfaceContainer", "surfaceContainerHigh", "surfaceContainerHighest",
  "onSurface", "onSurfaceVariant", "outline", "outlineVariant", "inverseSurface", "inverseOnSurface",
  "error", "onError", "errorContainer", "onErrorContainer",
] as const;

export function schemeFromSeed(seedHex: string, opts: SchemeOptions = {}): Palette {
  const parsed = hexToRgb(seedHex);
  const rgb = parsed ?? [103, 80, 164];
  const lch = labToLch(rgbToLab(rgb[0], rgb[1], rgb[2]));
  const h = lch.h;
  const primaryC = opts.keepChroma ? Math.min(lch.C, 60) : Math.max(36, Math.min(lch.C, 60));
  const fam: Record<string, (L: number) => string> = {
    P: (L) => tone(L, primaryC, h),
    S: (L) => tone(L, primaryC / 3, h),
    T: (L) => tone(L, primaryC / 2, (h + 60) % 360),
    N: (L) => tone(L, 3, h),
    NV: (L) => tone(L, 7, h),
  };
  const familyOf = (role: string) =>
    /rimary/.test(role) ? "P" : /econdary/.test(role) ? "S" : /ertiary/.test(role) ? "T"
      : /Variant|^outline/.test(role) ? "NV" : "N";
  const k = tonesFor(!!opts.dark, opts.contrast ?? "standard");
  const out: Palette = { seed: parsed ? rgbToHex(rgb[0], rgb[1], rgb[2]) : seedHex.toUpperCase() };
  for (const role of Object.keys(k)) out[role] = fam[familyOf(role)](k[role]);
  return { ...out, ...(opts.dark ? ERROR_DARK : ERROR_LIGHT) };
}

export type ThemeInput = { paletteKey?: string; customPalette?: Palette; dark: boolean; contrast: Contrast };

/** Same rule as Canvas `paletteOf`: light + standard uses the stored palette as authored;
 *  dark and other contrasts are generated from its seed (presets keep their chroma). */
export function paletteOf(t: ThemeInput): Palette {
  const list = presets as Palette[];
  const custom = t.paletteKey === "custom" && t.customPalette;
  const base: Palette = custom || list.find((p) => p.key === t.paletteKey) || list[0];
  if (!t.dark && t.contrast === "standard") {
    if (base.secondary) return base;
    const seed = base.seed ?? base.primary;
    return { ...base, secondary: schemeFromSeed(seed, { keepChroma: !custom }).secondary };
  }
  const seed = base.seed ?? base.primary;
  return schemeFromSeed(seed, { dark: t.dark, contrast: t.contrast, keepChroma: !custom });
}
