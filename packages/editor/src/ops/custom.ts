// A part that is a component of the designer's own: which are declared, and setting the values of its props.
import { componentOf, CUSTOM, customName, setProblems, valueProblem, type Component, type Value } from "../../../screen2app/src/core/components.ts";
import { clone, locate } from "./find.ts";
import type { Design, Item } from "./types.ts";

const declared = (d: Design): Record<string, unknown> => (typeof d.components === "object" && d.components !== null ? (d.components as Record<string, unknown>) : {});

/** the components the design declares, by name */
export const namesOf = (d: Design): string[] => Object.keys(declared(d)).sort();

/** the declaration behind a part of kind `custom:<Name>`, or null for any other part */
export function componentFor(d: Design, item: Item): { name: string; comp: Component } | null {
  const name = customName(item.kind);
  return name && declared(d)[name] ? { name, comp: componentOf(declared(d)[name]) } : null;
}

/** set one prop of a custom part; `null` puts the default back. A value of the wrong type is refused. */
export function setCustomProp(d: Design, id: string, key: string, value: Value | null): Design {
  const next = clone(d);
  const f = locate(next, id);
  const c = f && componentFor(next, f.item);
  if (!f || !c) throw new Error(`"${id}" is not a component of your own`);
  const decl = c.comp.props[key];
  if (!decl) throw new Error(`${c.name} has no prop "${key}"`);
  const props = { ...((f.item.props as Record<string, unknown> | undefined) ?? {}) };
  if (value === null) delete props[key];
  else {
    const bad = valueProblem(decl, value);
    if (bad) throw new Error(`${key} ${bad}`);
    props[key] = value;
  }
  if (Object.keys(props).length) f.item.props = props; else delete f.item.props;
  return next;
}

export { CUSTOM, setProblems };
export type { Value };
