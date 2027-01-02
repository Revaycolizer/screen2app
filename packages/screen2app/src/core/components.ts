// Components of the designer's own: declared in the design (`components`), written as `components/<Name>.tsx` beside it.
// A part of one has `kind: "custom:<Name>"` and `props` for the values. Neutral data: no target code here.
import { colorRef, colorVar } from "./colors.ts";
export type Value = string | number | boolean;
export const PROP_TYPES = ["text", "number", "boolean", "choice", "color"] as const;
export type PropDecl = { type: (typeof PROP_TYPES)[number]; label?: string; default?: Value; options?: string[] };
export type Component = { props: Record<string, PropDecl>; size: { w: number; h: number } };

export const CUSTOM = "custom:";
export const customName = (kind: unknown): string | null => (typeof kind === "string" && kind.startsWith(CUSTOM) ? kind.slice(CUSTOM.length) : null);
/** where a component's file is, beside the design and in the generated app */
export const componentFile = (name: string): string => `components/${name}.tsx`;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const RESERVED = ["part", "key", "ref", "children"];

/** what is wrong with one value for a declared prop, or null */
export function valueProblem(d: PropDecl, v: unknown): string | null {
  switch (d.type) {
    case "text": return typeof v === "string" && v.length <= 500 ? null : "must be text of at most 500 characters";
    case "number": return typeof v === "number" && Number.isFinite(v) ? null : "must be a number";
    case "boolean": return typeof v === "boolean" ? null : "must be true or false";
    case "color": return typeof v === "string" && (/^#[0-9a-f]{6}$/i.test(v) || colorRef(v) !== null) ? null : "must be a colour like #1a73e8, or a colour variable like $brand";
    case "choice": return typeof v === "string" && (d.options ?? []).includes(v) ? null : `must be one of ${(d.options ?? []).join(", ")}`;
  }
}

/** problems with the `components` block of a design */
export function declProblems(raw: unknown): string[] {
  if (raw === undefined) return [];
  if (!isObj(raw)) return ["components: must be an object of name -> { props, size }"];
  const out: string[] = [];
  for (const [name, c] of Object.entries(raw)) {
    const at = `components.${name}`;
    if (!/^[A-Z][A-Za-z0-9]*$/.test(name)) out.push(`${at}: a component name starts with a capital letter and has only letters and digits`);
    if (!isObj(c)) { out.push(`${at}: must be an object`); continue; }
    const sz = c.size;
    if (sz !== undefined && !(isObj(sz) && [sz.w, sz.h].every((n) => typeof n === "number" && n >= 1 && n <= 4000))) out.push(`${at}.size: needs w and h between 1 and 4000`);
    if (c.props !== undefined && !isObj(c.props)) { out.push(`${at}.props: must be an object`); continue; }
    for (const [k, d] of Object.entries((c.props ?? {}) as Record<string, unknown>)) {
      const pk = `${at}.props.${k}`;
      if (!/^[a-z][A-Za-z0-9]*$/.test(k) || RESERVED.includes(k)) out.push(`${pk}: a prop name starts with a lowercase letter and is not one of ${RESERVED.join(", ")}`);
      if (!isObj(d) || !(PROP_TYPES as readonly string[]).includes(String(d.type))) { out.push(`${pk}: type must be one of ${PROP_TYPES.join(", ")}`); continue; }
      const decl = d as unknown as PropDecl;
      if (decl.type === "choice" && !(Array.isArray(decl.options) && decl.options.length > 0 && decl.options.every((o) => typeof o === "string" && o !== ""))) out.push(`${pk}: a choice needs a list of options`);
      else if (decl.default !== undefined) { const p = valueProblem(decl, decl.default); if (p) out.push(`${pk}.default ${p}`); }
    }
  }
  return out;
}

/** the declaration with its defaults filled in */
export const componentOf = (raw: unknown): Component => {
  const c = (isObj(raw) ? raw : {}) as { props?: Record<string, PropDecl>; size?: { w: number; h: number } };
  return { props: c.props ?? {}, size: c.size ?? { w: 380, h: 120 } };
};

/** the value of every declared prop: what the part sets, else the default; a prop with neither is left out */
export function valuesOf(c: Component, set: unknown): Record<string, Value> {
  const given = isObj(set) ? set : {};
  const out: Record<string, Value> = {};
  for (const [k, d] of Object.entries(c.props)) {
    const v = given[k] !== undefined ? given[k] : d.default;
    const ref = d.type === "color" ? colorRef(v) : null;
    if (v !== undefined) out[k] = ref ? colorVar(ref) : (v as Value);
  }
  return out;
}

/** problems with the values a part sets */
export function setProblems(c: Component, set: unknown): string[] {
  if (set === undefined) return [];
  if (!isObj(set)) return ["props: must be an object"];
  return Object.entries(set).flatMap(([k, v]) => {
    const d = c.props[k];
    if (!d) return [`props.${k}: the component declares no prop "${k}"`];
    const p = valueProblem(d, v);
    return p ? [`props.${k} ${p}`] : [];
  });
}

/** a colour prop that names a colour variable the design does not have */
export function refProblems(c: Component, set: unknown, colors: unknown): string[] {
  if (!isObj(set)) return [];
  const have = isObj(colors) ? colors : {};
  return Object.entries(set).flatMap(([k, v]) => {
    const ref = c.props[k]?.type === "color" ? colorRef(v) : null;
    return ref && !(ref in have) ? [`props.${k}: the design has no colour variable "${ref}" (colors.${ref})`] : [];
  });
}
