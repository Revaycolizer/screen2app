// Generated transition test (`one verify`): for each transition kind, the FIRST link in the design
// that carries it is tapped; the test expects the target screen and the hidden transition mark to
// read "<kind> forward", then taps a back link and expects "<kind> back". Ids come from the model.
import { KINDS } from "../../../../motion/index.ts";
import type { Link, Model, Screen } from "../../core/model.ts";
import { byId, firstPart } from "./flowtest.ts";
import { header, lit } from "./jsx.ts";
import { iconName } from "./runtime/ui/kit.ts";

/** a link a user can tap: by test id (parts, rows) or by a unique accessible name (icons, tabs) */
export type Carrier = { kind: string; screen: Screen; link: Link; id: string | null; name: string | null };

/** how many controls on the screen answer to this accessible name (a locator by name must hit one) */
const named = (screen: Screen, name: string): number =>
  screen.nodes.flatMap((n) => (n.type === "group" ? n.parts : n.list.rows)).reduce(
    (k, p) => k + [p.label, iconName(p.icon), iconName(p.icon2), ...p.tabs.map((t) => t.label || iconName(t.icon))].filter((x) => x === name).length, 0);

export function carriers(model: Model): Carrier[] {
  const out: Carrier[] = [];
  for (const screen of model.screens) {
    for (const n of screen.nodes) {
      for (const p of n.type === "group" ? n.parts : n.list.rows) {
        if (p.kind === "dialog") continue;
        const add = (link: Link, id: string | null, name: string | null) => out.push({ kind: link.transition, screen, link, id, name });
        if (p.action) add(p.action, p.id, null);
        for (const [slot, link] of Object.entries(p.actions)) {
          const t = slot.startsWith("tab:") ? p.tabs[Number(slot.slice(4))] : null;
          const name = t ? t.label || iconName(t.icon) : iconName(slot === "icon2" ? p.icon2 : p.icon);
          if (name && named(screen, name) === 1) add(link, null, name);
        }
      }
    }
  }
  return out;
}

/** CSS selector for a carrier in the running app (frame capture); tests use roles and test ids */
export const selectorOf = (c: Carrier): string => (c.id ? `[data-testid="${c.id}"]` : `[aria-label="${c.name}"]`);
const locator = (c: Carrier) => (c.id ? `app.getByTestId(${lit(c.id)})` : `app.getByRole("button", { name: ${lit(c.name!)} })`);

/** per kind: the first forward link, the screen it opens and a back link on that screen (or null) */
export function firstByKind(model: Model) {
  const all = carriers(model);
  return KINDS.filter((k) => k !== "none").flatMap((kind) => {
    const from = all.find((c) => c.kind === kind && c.link.route && byId(model, c.link.to));
    if (!from) return [];
    const to = byId(model, from.link.to)!;
    return [{ kind, from, to, back: all.find((c) => c.screen === to && c.link.to === "back") ?? null }];
  });
}

export function emitFlowMotion(model: Model): string | null {
  const found = firstByKind(model);
  if (!found.length) return null;
  const mark = (text: string) => `  await expect(app.getByTestId("transition-last")).toHaveText(${lit(text)});`;
  const t = [header("transition tests", model.title), `import { expect, open, test } from "one/test";`];
  for (const { kind, from, to, back } of found) {
    t.push("", `test(${lit(`transition ${kind}: ${from.id ?? from.name} plays ${kind} forward${back ? ", back plays it reversed" : ""}`)}, async () => {`,
      `  const app = await open(${lit(from.screen.route)});`, mark("none"), `  await ${locator(from)}.tap();`,
      `  await expect(app.getByTestId(${lit(firstPart(to)!)})).toExist();`, mark(`${kind} forward`));
    if (back) t.push("  await app.clock.advance(700);", `  await ${locator(back)}.tap();`, mark(`${kind} back`));
    t.push("});");
  }
  return t.join("\n");
}
