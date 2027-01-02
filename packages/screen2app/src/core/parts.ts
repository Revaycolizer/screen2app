// Design item -> neutral Part (every optional field normalised, links resolved to routes).
import type { Link, Part, Tab } from "./model.ts";
import { partColorsOf } from "./partcolors.ts";
import { componentOf, customName, valuesOf, type Component } from "./components.ts";
import { validateOf } from "./validate-types.ts";

type Routes = Map<string, { route: string }>;
const str = (v: unknown): string | null => (typeof v === "string" && v !== "" ? v : null);
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** an untagged link slides; a navigation-bar tab passes "fade" as its default; an explicit "none" stays none */
export function linkOf(a: unknown, routes: Routes, dflt = "slide"): Link | null {
  if (typeof a !== "object" || a === null) return null;
  if (typeof (a as { open?: unknown }).open === "string") return { to: "", route: null, transition: "none", open: (a as { open: string }).open };
  const { to, transition } = a as { to?: unknown; transition?: unknown };
  if (typeof to !== "string") return null;
  return { to, route: to === "back" ? null : routes.get(to)?.route ?? null, transition: str(transition) ?? dflt };
}

function tabsOf(v: unknown): Tab[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((t): t is Record<string, unknown> => typeof t === "object" && t !== null)
    .map((t) => ({ label: typeof t.label === "string" ? t.label : "", icon: str(t.icon), ...(typeof t.text === "string" && t.text ? { text: t.text } : {}) }));
}

export function partOf(it: Record<string, unknown>, routes: Routes, components: Record<string, unknown> = {}): Part {
  const name = customName(it.kind);
  const comp: Component | null = name && components[name] ? componentOf(components[name]) : null;
  const actions: Record<string, Link> = {};
  if (typeof it.actions === "object" && it.actions !== null) {
    for (const slot of Object.keys(it.actions).sort()) {
      const l = linkOf((it.actions as Record<string, unknown>)[slot], routes, slot.startsWith("tab:") ? "fade" : "slide");
      if (l) actions[slot] = l;
    }
  }
  const validate = validateOf(String(it.id), String(it.kind), it["x-validate"]);
  return {
    id: String(it.id),
    kind: String(it.kind),
    label: typeof it.label === "string" ? it.label : "",
    icon: str(it.icon),
    icon2: str(it.icon2),
    variant: str(it.variant) ?? "filled",
    supporting: str(it.supporting),
    tabs: tabsOf(it.tabs),
    selected: num(it.selected),
    checked: it.checked === true,
    value: num(it.value),
    size: num(it.size) ?? comp?.size.w ?? null,
    size2: num(it.size2) ?? comp?.size.h ?? null,
    fill: str(it.fill),
    bold: it.bold === true,
    src: str(it.src),
    noImage: it.noImage === true,
    trailingSwitch: it.switch === true,
    radiusTop: num(it.radiusTop),
    radiusBottom: num(it.radiusBottom),
    contained: it.contained === true,
    wavy: it.wavy === true,
    trackThickness: num(it.trackThickness),
    note: str(it.note),
    action: linkOf(it.action, routes),
    actions,
    ...(it.source === "one" ? { source: "one" as const } : {}),
    ...(name && comp ? { custom: { name, props: valuesOf(comp, it.props) } } : {}),
    ...(partColorsOf(it, String(it.kind), str(it.variant) ?? "filled", str(it.fill)) ? { colors: partColorsOf(it, String(it.kind), str(it.variant) ?? "filled", str(it.fill)) } : {}),
    ...(validate ? { validate } : {}),
  };
}
