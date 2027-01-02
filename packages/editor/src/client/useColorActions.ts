import { dropColor, putColor, renameColor, setItemColor, type ColorVar } from "../ops/colors.ts";
import { setTitle } from "../ops/project.ts";
import type { Design } from "../ops/types.ts";

/** edits of the colour variables; a rename or delete that cannot be done answers with the reason, and changes nothing */
export function useColorActions(change: (f: (d: Design) => Design, key?: string) => void, current: () => Design | null) {
  const apply = (r: Design | string, key?: string): string | null => { if (typeof r === "string") return r; change(() => r, key); return null; };
  return {
    setPartColor: (id: string, slot: "fill" | "ink", value: string | null) => change((d) => setItemColor(d, id, slot, value), `partcolor:${id}:${slot}`),
    setTitle: (title: string) => change((d) => setTitle(d, title), "project:title"),
    setColor: (name: string, v: ColorVar) => change((d) => putColor(d, name, v), `color:${name}`),
    renameColor: (from: string, to: string): string | null => { const d = current(); return d ? apply(renameColor(d, from, to), `color:${to}`) : null; },
    removeColor: (name: string): string | null => { const d = current(); return d ? apply(dropColor(d, name)) : null; },
  };
}
