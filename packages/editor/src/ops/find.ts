import type { Design, Found } from "./types.ts";

/** where an item lives, or null */
export function locate(d: Design, id: string): Found | null {
  for (const group of d.groups) {
    const index = group.items.findIndex((i) => i.id === id);
    if (index >= 0) return { group, index, item: group.items[index] };
  }
  return null;
}

/** every id in the file: frames, groups and items share one namespace so a new id never collides */
export const allIds = (d: Design): Set<string> =>
  new Set([...d.frames.map((f) => f.id), ...d.groups.map((g) => g.id), ...d.groups.flatMap((g) => g.items.map((i) => i.id)), ...boxIds(d)]);

type Raw = Record<string, unknown>;
/** the ids the containers of a design have written */
export const boxIds = (d: Design): string[] =>
  d.frames.flatMap((f) => (f.root ? nodesOf(f.root as Raw).flatMap((n) => (typeof n.id === "string" ? [n.id] : [])) : []));

/** a node and everything under it */
export const nodesOf = (n: Raw): Raw[] => [n, ...(Array.isArray(n.children) ? (n.children as Raw[]).flatMap(nodesOf) : [])];

export function uniqueId(d: Design, base: string): string {
  const taken = allIds(d);
  if (!taken.has(base)) return base;
  for (let n = 2; ; n++) if (!taken.has(`${base}-${n}`)) return `${base}-${n}`;
}

export const clone = <T>(v: T): T => structuredClone(v);
