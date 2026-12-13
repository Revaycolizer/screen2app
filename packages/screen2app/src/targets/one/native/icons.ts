// Icon names the Android icon cannot draw: warn at generate time, never stop the run.
import type { Model, Part } from "../../../core/model.ts";
import { RUNTIME_ICONS } from "../fonts.ts";
import { ICONS_1 } from "./iconnames-1.ts";
import { ICONS_2 } from "./iconnames-2.ts";
import { ICONS_3 } from "./iconnames-3.ts";
import { ICONS_4 } from "./iconnames-4.ts";

const NAME = /^[a-z0-9_]{1,64}$/;   // same rule as fonts.ts
let known: Set<string> | undefined;

export const knownIcon = (n: string): boolean => (known ??= new Set([ICONS_1, ICONS_2, ICONS_3, ICONS_4].flatMap((s) => s.split(",")).filter(Boolean))).has(n);

export function badIconNames(model: Model): { name: string; wellFormed: boolean }[] {
  const parts: Part[] = model.screens.flatMap((s) => s.nodes.flatMap((n) => (n.type === "group" ? n.parts : n.list.rows)));
  const all = [...RUNTIME_ICONS, ...model.lists.flatMap((l) => l.rows), ...parts].flatMap((p) =>
    typeof p === "string" ? [p] : [p.icon, p.icon2, ...p.tabs.map((t) => t.icon)]);
  return [...new Set(all.filter((n): n is string => !!n))].sort()
    .map((name) => ({ name, wellFormed: NAME.test(name) })).filter((i) => !i.wellFormed || !knownIcon(i.name));
}

export function iconWarnings(model: Model): string[] {
  return badIconNames(model).map(({ name, wellFormed }) => {
    const why = wellFormed ? "is not a Material Symbols icon; it will draw as an empty box on Android" : "is not a Material Symbols name (lowercase letters, digits, _); it will not draw on Android";
    return `icon ${JSON.stringify(name)} ${why}`;
  });
}
