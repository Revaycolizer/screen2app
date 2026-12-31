import { readFileSync } from "node:fs";

export type Doc = { frames: Record<string, unknown>[]; groups: { id: string; x: number; y: number; axis: string; items: Record<string, unknown>[] }[] };
export const pantry = (): Doc => JSON.parse(readFileSync(new URL("../../examples/pantry/design.json", import.meta.url), "utf8"));
export const item = (id: string, kind = "button", more = {}) => ({ id, kind, label: id, icon: null, variant: "filled", ...more });

/** Pantry with a Large layout for its first screen: a top bar, one button, and a list row group of text */
export function withLarge(extra: (d: Doc) => void = () => {}): Doc {
  const d = pantry();
  d.frames.push({ id: "home-large", name: "Pantry (large)", of: "home", size: "large", x: 0, y: 1100, w: 1280, h: 800 });
  d.groups.push({ id: "g-large-bar", x: 0, y: 1100, axis: "x", items: [item("large-bar", "topAppBar", { label: "Pantry", icon: "menu" })] });
  d.groups.push({ id: "g-large-add", x: 640, y: 1300, axis: "y", items: [item("large-add", "button", { label: "Add item", action: { to: "add", transition: "slide" } })] });
  extra(d);
  return d;
}
