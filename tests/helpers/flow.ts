import { readFileSync } from "node:fs";

type Raw = Record<string, unknown>;
export type Design = { frames: Raw[]; groups: { id: string; x: number; y: number; axis: string; items: Raw[] }[]; [k: string]: unknown };

export const pantry = (): Design => JSON.parse(readFileSync(new URL("../../examples/pantry/design.json", import.meta.url), "utf8"));

/** Home as containers: bar, tabs, a row of the list beside the add button, and the bottom bar on phones only */
export const homeRoot = (): Raw => ({
  box: "column",
  children: [
    { group: "g-home-bar" },
    { group: "g-home-tabs" },
    { box: "row", gap: 24, at: { desktop: { gap: 48 } }, children: [{ group: "g-home-list", width: "fill" }, { group: "g-home-fab", show: ["phone", "tablet"] }] },
    { group: "g-home-nav", show: ["phone"] },
  ],
});

/** Pantry with Home built from containers; `edit` may change the design or the root before it is returned */
export function withFlow(edit: (d: Design, root: Raw) => void = () => {}): Design {
  const d = pantry();
  const root = homeRoot();
  edit(d, root);
  d.frames.find((f) => f.id === "home")!.root = root;
  return d;
}
