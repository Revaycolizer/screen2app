// Colours of one part (`colors: { fill, ink }` on an item): a colour is #rrggbb or `$name`, a colour variable of the design.
// A part reads Material roles from the theme (--md-primary, ...); its colours are those roles set on the part alone,
// so nothing inside the kit changes and the part and what is inside it follow. A neutral table: no target code here.
import { COLOR_NAME, colorRef, colorVar, type PartColors } from "./colors.ts";

export type { PartColors };
export type Roles = { fill: string[]; ink: string[] };
export const SLOTS = ["fill", "ink"] as const;
export const SLOT_LABEL = { fill: "Fill", ink: "Text and icons" } as const;

const BUTTON: Record<string, Roles> = {
  filled: { fill: ["primary"], ink: ["onPrimary"] },
  tonal: { fill: ["secondaryContainer"], ink: ["onSecondaryContainer"] },
  elevated: { fill: ["surfaceContainerLow"], ink: ["primary"] },
  outlined: { fill: [], ink: ["primary"] },
  text: { fill: [], ink: ["primary"] },
};
const ACCENT: Roles = { fill: [], ink: ["primary"] };
const FIELD: Roles = { fill: ["surfaceContainerHighest", "surface"], ink: ["onSurface"] };

/** the theme roles a part of this kind draws with, by slot; null when the kind takes no colours of its own */
export function rolesOf(kind: string, variant: string, fill?: string | null): Roles | null {
  switch (kind) {
    case "button": case "iconButton": case "fab": case "extendedFab": return BUTTON[variant] ?? BUTTON.filled;
    case "chip": return { fill: ["secondaryContainer", "surfaceContainerLow"], ink: ["onSecondaryContainer", "onSurfaceVariant"] };
    case "card": return { fill: [fill ?? (variant === "elevated" ? "surfaceContainerLow" : variant === "outlined" ? "surface" : "surfaceContainerHighest")], ink: ["onSurface"] };
    case "box": case "bottomSheet": return { fill: [fill ?? "surfaceContainerLow"], ink: [] };
    case "dialog": return { fill: ["surfaceContainerHigh"], ink: ["onSurface", "onSurfaceVariant"] };
    case "sheet": return { fill: ["surfaceContainerLow"], ink: ["onSurfaceVariant"] };
    case "menu": return { fill: ["surfaceContainer"], ink: ["onSurface"] };
    case "tabs": return { fill: ["surface"], ink: ["primary"] };
    case "accordion": return { fill: ["surfaceContainerLow"], ink: ["onSurface", "onSurfaceVariant"] };
    case "searchBar": return { fill: ["surfaceContainerHigh", "surface"], ink: ["onSurface"] };
    case "toolbar": return variant === "filled" ? { fill: ["primaryContainer"], ink: ["onPrimaryContainer"] } : { fill: ["surfaceContainer"], ink: ["onSurfaceVariant"] };
    case "listItem": return { fill: ["surfaceContainerLow"], ink: ["onSurface"] };
    case "text": return { fill: [], ink: ["onSurface"] };
    case "badge": return { fill: ["error"], ink: ["onError"] };
    case "snackbar": return { fill: ["inverseSurface"], ink: ["inverseOnSurface"] };
    case "topAppBar": return { fill: ["surfaceContainer"], ink: ["onSurface"] };
    case "bottomNav": case "navRail": return { fill: ["surfaceContainer"], ink: ["onSurfaceVariant", "onSurface"] };
    case "textField": case "select": case "datePicker": case "timePicker": return FIELD;
    case "switch": case "checkbox": case "radio": case "slider": case "linearProgress": case "circularProgress": case "loadingIndicator": return ACCENT;
    case "divider": return { fill: [], ink: ["outlineVariant"] };
    default: return null;
  }
}

const HEX = /^#[0-9a-f]{6}$/i;
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
export const colorValue = (v: string): string => { const r = colorRef(v); return r ? colorVar(r) : v; };

/** what is wrong with an item's `colors`, given the design's variables */
export function partColorProblems(it: Record<string, unknown>, variables: unknown): string[] {
  if (it.colors === undefined) return [];
  if (!isObj(it.colors)) return ["colors: must be { fill, ink }"];
  const roles = rolesOf(String(it.kind), String(it.variant ?? "filled"), typeof it.fill === "string" ? it.fill : null);
  const have = isObj(variables) ? variables : {};
  return Object.entries(it.colors).flatMap(([k, v]) => {
    if (!(SLOTS as readonly string[]).includes(k)) return [`colors.${k}: a part has "fill" and "ink" colours`];
    if (!roles || roles[k as "fill" | "ink"].length === 0) return [`colors.${k}: a ${String(it.kind)} with this look has no ${k} to colour`];
    const ref = colorRef(v);
    if (typeof v === "string" && HEX.test(v)) return [];
    if (ref) return ref in have ? [] : [`colors.${k}: the design has no colour variable "${ref}"`];
    return [`colors.${k}: must be #rrggbb or a variable like $brand`];
  });
}

/** the colours of a part as the model keeps them: only valid slots the part has roles for */
export function partColorsOf(it: Record<string, unknown>, kind: string, variant: string, fill: string | null): PartColors | undefined {
  const roles = rolesOf(kind, variant, fill);
  if (!roles || !isObj(it.colors)) return undefined;
  const out: PartColors = {};
  for (const k of SLOTS) {
    const v = (it.colors as Record<string, unknown>)[k];
    if (roles[k].length && typeof v === "string" && (HEX.test(v) || (colorRef(v) !== null && COLOR_NAME.test(v.slice(1))))) out[k] = v;
  }
  return Object.keys(out).length ? out : undefined;
}

/** the custom properties that carry a part's colours, in a fixed order; null when it has none */
export function tintVars(kind: string, variant: string, fill: string | null, colors: PartColors | undefined): Record<string, string> | null {
  const roles = colors ? rolesOf(kind, variant, fill) : null;
  if (!roles || !colors) return null;
  const out: Record<string, string> = {};
  for (const k of SLOTS) if (colors[k]) for (const r of roles[k]) out[`--md-${r}`] = colorValue(colors[k]!);
  return Object.keys(out).length ? out : null;
}
