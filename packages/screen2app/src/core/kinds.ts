// Every part kind a Canvas design may hold, with the size Canvas draws when the design omits it.
// Neutral data: no target code here. Targets decide which kinds they can render.

export const KINDS = [
  "button", "iconButton", "fab", "extendedFab", "splitButton", "fabMenu", "chip",
  "topAppBar", "bottomNav", "navRail", "toolbar", "tabs", "searchBar", "card", "listItem", "box",
  "bottomSheet", "dialog", "snackbar", "textField", "select", "switch", "checkbox", "radio",
  "slider", "text", "image", "camera", "map", "divider", "badge", "loadingIndicator",
  "linearProgress", "circularProgress", "carousel", "datePicker", "timePicker", "accordion", "menu", "popover", "sheet",
] as const;

export type Kind = (typeof KINDS)[number];
export const isKind = (k: unknown): k is Kind => typeof k === "string" && (KINDS as readonly string[]).includes(k);

/** kinds whose value a user edits: a screen holding one is a form */
export const INPUT_KINDS: readonly string[] = ["textField", "select", "switch", "checkbox", "radio", "slider"];

type Sized = { kind: string; label: string; icon: string | null; size?: number | null; size2?: number | null; tabs?: unknown[] };

/** rough width of a text-sized part: padding + icon + label at ~8.4dp per character */
const textWidth = (p: Sized, pad: number, font = 8.4) =>
  Math.round(pad * 2 + (p.icon ? 26 : 0) + p.label.length * font);

/** width x height in dp, as Canvas draws the part by default (agent.md "Kinds" table) */
export function defaultSize(p: Sized): { w: number; h: number } {
  const w = p.size ?? undefined;
  const h = p.size2 ?? undefined;
  switch (p.kind) {
    case "topAppBar": return { w: w ?? 412, h: h ?? 88 };
    case "bottomNav": return { w: w ?? 412, h: 104 };
    case "navRail": return { w: 96, h: h ?? 800 };
    case "tabs": return { w: w ?? 412, h: 48 };
    case "searchBar": case "textField": case "select": case "datePicker": case "timePicker": return { w: w ?? 380, h: 56 };
    case "menu": return { w: w ?? 220, h: 16 + 48 * Math.max(1, p.tabs?.length ?? 0) };
    case "popover": return { w: w ?? 280, h: h ?? 96 };
    case "sheet": return { w: w ?? 412, h: h ?? 104 + 48 * Math.max(0, p.tabs?.length ?? 0) };
    case "accordion": return { w: w ?? 380, h: h ?? 56 * Math.max(1, p.tabs?.length ?? 0) }; // closed: one 56dp row per section
    case "button": case "extendedFab": case "splitButton": return { w: w ?? textWidth(p, 24), h: 56 };
    case "iconButton": return { w: 48, h: 48 };
    case "fab": return { w: w ?? 56, h: w ?? 56 };
    case "fabMenu": return { w: 220, h: h ?? 240 };
    case "toolbar": { const n = Math.max(1, p.tabs?.length ?? 0); return { w: 16 + n * 48 + (n - 1) * 4, h: 64 }; } // hugs its icons, as Canvas toolbarWidth
    case "chip": return { w: w ?? textWidth(p, 16), h: 32 };
    case "card": return { w: w ?? 380, h: h ?? 223 };
    case "listItem": return { w: w ?? 380, h: h ?? 72 };
    case "box": case "bottomSheet": return { w: w ?? 412, h: h ?? 220 };
    case "dialog": return { w: w ?? 312, h: h ?? 220 };
    case "snackbar": return { w: w ?? 344, h: 48 };
    case "switch": return { w: w ?? textWidth(p, 0) + 64, h: 48 };
    case "checkbox": case "radio": return { w: w ?? textWidth(p, 0) + 48, h: 40 };
    case "slider": return { w: w ?? 380, h: 44 };
    case "text": return { w: Math.round(p.label.length * (w ?? 28) * 0.55), h: Math.round((w ?? 28) * 1.35) }; // size = font size
    case "image": return { w: w ?? 200, h: w ?? 200 };
    case "camera": return { w: w ?? 380, h: h ?? 507 };
    case "map": return { w: w ?? 380, h: h ?? 285 };
    case "divider": return { w: w ?? 380, h: 16 };
    case "badge": return { w: 16, h: 16 };
    case "linearProgress": return { w: w ?? 380, h: 24 };
    case "loadingIndicator": case "circularProgress": return { w: w ?? 48, h: w ?? 48 };
    default: return { w: w ?? 380, h: h ?? 300 };
  }
}
