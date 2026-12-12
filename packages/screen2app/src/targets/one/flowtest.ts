// Generated end-to-end tests (`one verify` runs them in Chromium against the built app):
// every screen renders, a link navigates, a form submits, lists page in by scrolling,
// a failed page retries with the same cursor, and the breaker state reaches the screen.
import type { Model, Node, Part, Screen } from "../../core/model.ts";
import { header, lit } from "./jsx.ts";
import { fillLines } from "./flowvalid.ts";

export const firstPart = (s: Screen): string | null => {
  for (const n of s.nodes) if (n.type === "group") return n.parts[0].id;
  const l = s.nodes.find((n): n is Extract<Node, { type: "list" }> => n.type === "list");
  return l ? l.list.rows[0].id : null;
};
export const partsOf = (s: Screen): Part[] => s.nodes.flatMap((n) => (n.type === "group" ? n.parts : n.list.rows));
export const byId = (m: Model, id: string) => m.screens.find((s) => s.id === id);

export function emitFlowTest(model: Model, labels: Record<string, string>): string {
  const t: string[] = [header("flow tests", model.title), `import { expect, open, test } from "one/test";`, "", "const run = Date.now().toString(36);"];
  for (const s of model.screens) {
    const p = firstPart(s);
    if (p) t.push("", `test(${lit(`screen ${s.name} (${s.route}) renders`)}, async () => {`, `  const app = await open(${lit(s.route)});`, `  await expect(app.getByTestId(${lit(p)})).toExist();`, "});");
  }
  const home = model.screens[0];
  const link = partsOf(home).find((p) => p.action?.route && byId(model, p.action.to));
  if (link) {
    const to = firstPart(byId(model, link.action!.to)!);
    t.push("", `test(${lit(`tapping ${link.id} opens ${link.action!.route}`)}, async () => {`, `  const app = await open(${lit(home.route)});`,
      `  await app.getByTestId(${lit(link.id)}).tap();`, `  await expect(app.getByTestId(${lit(to!)})).toExist();`, "});");
  }
  for (const form of model.screens.filter((s) => s.form?.submit)) {
    const opener = model.screens.find((s) => s !== form && partsOf(s).some((p) => p.action?.to === form.id));
    const trigger = opener && partsOf(opener).find((p) => p.action?.to === form.id);
    const submit = partsOf(form).find((p) => p.id === form.form!.submit)!;
    const after = submit.action?.to === "back" ? opener : byId(model, submit.action?.to ?? "");
    if (!opener || !trigger || !after) continue;
    t.push("", `test(${lit(`form ${form.name}: submit sends the values and continues`)}, async () => {`, `  const app = await open(${lit(opener.route)});`,
      ...(opener.form?.submit === trigger.id ? fillLines(opener) : []), `  await app.getByTestId(${lit(trigger.id)}).tap();`, "  await app.clock.advance(700); // the screen swap happens inside the route transition",
      ...fillLines(form), `  await app.getByTestId(${lit(submit.id)}).tap();`, "  await app.clock.advance(700);",
      `  await expect(app.getByTestId(${lit(firstPart(after)!)})).toExist();`, "});");
  }
  const list = model.lists[0];
  if (list) {
    const route = byId(model, list.screenId)!.route;
    const last = list.rows[list.rows.length - 1].id;
    t.push("", `test(${lit(`list ${list.id}: every page arrives by scrolling, once`)}, async () => {`, `  const app = await open(${lit(route)});`,
      `  await expect(app.getByTestId(${lit(last)})).toExist();`, ...list.rows.map((r) => `  await expect(app.getByTestId(${lit(r.id)})).toHaveCount(1);`), "});");
    t.push("", `test(${lit(`list ${list.id}: a failed page shows retry; retry loads it once`)}, async () => {`,
      `  const app = await open(${lit(route)} + "?fault=e" + run + ":1:2");`,
      `  await expect(app.getByText(${lit(labels.error)})).toExist();`,
      `  await app.getByRole("button", { name: ${lit(labels.retry)} }).tap();`,
      `  await expect(app.getByTestId(${lit(list.rows[2].id)})).toExist();`, `  await expect(app.getByTestId(${lit(list.rows[1].id)})).toHaveCount(1);`, "});");
    t.push("", `test(${lit(`list ${list.id}: repeated failures open the breaker and the screen says so`)}, async () => {`,
      `  const app = await open(${lit(route)} + "?fault=b" + run + ":0:99");`,
      `  for (let i = 0; i < 2; i++) {`, "    await app.clock.advance(1500);",
      `    await app.getByRole("button", { name: ${lit(labels.retry)} }).tap();`, "  }", "  await app.clock.advance(1500);",
      `  await expect(app.getByText(${lit(labels.paused)})).toExist();`, "});");
  }
  return t.join("\n");
}
