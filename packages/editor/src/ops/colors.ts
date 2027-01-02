import { COLOR_NAME, colorRef, type ColorVar, type Colors } from "../../../screen2app/src/core/colors.ts";
import { customName } from "../../../screen2app/src/core/components.ts";
import type { Design } from "./types.ts";

export type { ColorVar };
export { COLOR_NAME };

const obj = (v: unknown): Record<string, unknown> => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

/** the design's colour variables, by name */
export const colorList = (d: Design): [string, ColorVar][] => Object.entries((d.colors as Colors | undefined) ?? {}).sort(([a], [b]) => (a < b ? -1 : 1));

/** every (part id, prop) that uses `$name`: a component's colour props, and a part's own fill and ink colours */
export function colorUses(d: Design, name: string): { id: string; prop: string }[] {
  const comps = obj(d.components);
  return d.groups.flatMap((g) => g.items.flatMap((it) => {
    const cn = customName(it.kind), decl = cn ? obj(obj(comps[cn]).props) : {};
    const own = Object.entries(obj(it.colors)).filter(([, v]) => colorRef(v) === name).map(([k]) => ({ id: it.id, prop: k }));
    return [...Object.entries(obj(it.props)).filter(([k, v]) => obj(decl[k]).type === "color" && colorRef(v) === name).map(([k]) => ({ id: it.id, prop: k })), ...own];
  }));
}

const withColors = (d: Design, f: (c: Colors) => Colors): Design => {
  const next = f({ ...((d.colors as Colors | undefined) ?? {}) });
  const { colors: _old, ...rest } = d;
  return Object.keys(next).length ? { ...rest, colors: next } : (rest as Design);
};

/** a name that is free: color-1, color-2, ... */
export const freeName = (d: Design): string => { const have = new Set(colorList(d).map(([n]) => n)); for (let i = 1; ; i++) if (!have.has(`color-${i}`)) return `color-${i}`; };

export const putColor = (d: Design, name: string, v: ColorVar): Design => withColors(d, (c) => ({ ...c, [name]: v }));

/** removing a colour that parts still use is refused: the reason, or the design without it */
export function dropColor(d: Design, name: string): Design | string {
  const n = colorUses(d, name).length;
  return n ? `"${name}" is used by ${n} prop${n > 1 ? "s" : ""}: change those first` : withColors(d, (c) => Object.fromEntries(Object.entries(c).filter(([k]) => k !== name)));
}

/** the new name, or why not; every use follows the rename */
export function renameColor(d: Design, from: string, to: string): Design | string {
  if (from === to) return d;
  if (!COLOR_NAME.test(to)) return "a name is lowercase letters, digits and dashes, starting with a letter";
  if (colorList(d).some(([n]) => n === to)) return `"${to}" is taken`;
  const uses = new Set(colorUses(d, from).map((u) => `${u.id}\u0000${u.prop}`));
  const moved = withColors(d, (c) => Object.fromEntries(Object.entries(c).map(([k, v]) => [k === from ? to : k, v])));
  const follow = (id: string, bag: unknown, prefix: boolean) => Object.fromEntries(Object.entries(obj(bag)).map(([k, v]) => [k, uses.has(`${id}\u0000${k}`) && (prefix ? colorRef(v) === from : true) ? `$${to}` : v]));
  return { ...moved, groups: moved.groups.map((g) => ({ ...g, items: g.items.map((it) => ({
    ...it,
    ...(it.props ? { props: follow(it.id, it.props, false) } : {}),
    ...(it.colors ? { colors: follow(it.id, it.colors, true) } : {}),
  })) })) };
}

/** set one of a part's colours (#rrggbb or $name), or clear it with null; an empty `colors` is dropped so the design stays as before */
export function setItemColor(d: Design, id: string, slot: "fill" | "ink", value: string | null): Design {
  return { ...d, groups: d.groups.map((g) => ({ ...g, items: g.items.map((it) => {
    if (it.id !== id) return it;
    const next = { ...obj(it.colors) };
    if (value === null) delete next[slot]; else next[slot] = value;
    const { colors: _old, ...rest } = it;
    return (Object.keys(next).length ? { ...rest, colors: next } : rest) as typeof it;
  }) })) };
}
