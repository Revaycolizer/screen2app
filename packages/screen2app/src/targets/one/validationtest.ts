// Generated `one verify` tests for validated forms (tests/validation.one.test.ts): each rule of x-validate is
// driven through the real screen, the real endpoint and the real 422 path. Expected texts are asked of the
// app's own validator at test time, so they follow the design's `messages` and the library's wording.
import type { Model, Part, Screen } from "../../core/model.ts";
import { isSchemaRef, type BuiltinRules } from "../../core/validate-types.ts";
import { byId, firstPart, partsOf } from "./flowtest.ts";
import { box, fillLines, hasValidation } from "./flowvalid.ts";
import { header, lit } from "./jsx.ts";

type Bad = { title: string; value: string; side: "client" | "server" };

const exampleTitle = (label: string, x: string): string =>
  x === "" ? `empty ${label} is rejected and the screen stays` : x.length > 12 ? `over-long (${x.length} chars) ${label} is rejected` : `${label} ${x} is rejected`;

/** rejected inputs for one part; builtin rules give exact cases, a schema name only guessable ones */
export function badInputs(p: Part): Bad[] {
  const v = p.validate!;
  const label = p.label.toLowerCase();
  const c = (title: string, value: string): Bad => ({ title, value, side: "client" });
  if (isSchemaRef(v)) {
    const out: Bad[] = [];
    // the design's own examples (same inputs as the builtin cases); without them only a name-based guess is possible
    const given = v.examples?.invalid;
    if (given) given.forEach((x) => out.push(c(exampleTitle(label, x), x)));
    else if (/date|day/i.test(`${v.schema} ${p.id}`)) out.push(c(`bad ${label} is rejected`, "2026-13-45"));
    else if (/amount|price|number/i.test(`${v.schema} ${p.id}`)) out.push(c(`non-numeric ${label} is rejected`, "abc"));
    if (v.serverSchema) out.push({ title: "", value: "2000000", side: "server" });
    return out;
  }
  const r = v as BuiltinRules;
  const out: Bad[] = [];
  if (r.required) out.push(c(`empty ${label} is rejected and the screen stays`, ""));
  if (r.type === "number" || r.type === "integer") out.push(c(`non-numeric ${label} is rejected`, "abc"));
  if (r.minimum !== undefined) out.push(c(`${label} below ${r.minimum} is rejected`, String(Math.min(r.minimum - 1, -5))));
  if (r.maximum !== undefined) out.push(c(`${label} above ${r.maximum} is rejected`, String(r.maximum + 1)));
  if (r.minLength) out.push(c(`too short ${label} is rejected`, "".padEnd(r.minLength - 1, "x")));
  if (r.maxLength) out.push(c(`over-long ${label} is rejected`, "".padEnd(r.maxLength + 1, "x")));
  if (r.format === "date") out.push(c(`bad ${label} is rejected`, "2026-13-45"));
  const s = r.server;
  if (s?.maximum !== undefined) out.push({ title: "", value: String(s.maximum * 2), side: "server" });
  else if (s?.maxLength !== undefined) out.push({ title: "", value: "".padEnd(s.maxLength + 1, "x"), side: "server" });
  return out;
}

function test(model: Model, form: Screen, p: Part | null, bad: Bad | null): string[] | null {
  const opener = model.screens.find((s) => s !== form && partsOf(s).some((x) => x.action?.to === form.id));
  const trigger = opener && partsOf(opener).find((x) => x.action?.to === form.id);
  const submit = partsOf(form).find((x) => x.id === form.form?.submit);
  const next = submit && (submit.action?.to === "back" ? opener : byId(model, submit.action?.to ?? ""));
  if (!opener || !trigger || !submit || !next) return null;
  const name = `${form.name.toLowerCase()}: ` + (!p ? "valid input continues" : bad!.side === "server"
    ? `server-only rule: ${bad!.value.slice(0, 9)} passes the client, 422 shows the message on the field and input kept` : bad!.title);
  const head = ["", `test(${lit(name)}, async () => {`, `  const app = await open(${lit(opener.route)});`];
  const pre = opener.form?.submit === trigger.id ? fillLines(opener) : [];
  const tap = (id: string) => [`  await app.getByTestId(${lit(id)}).tap();`, "  await app.clock.advance(700);"];
  const fill = p && bad ? [...fillLines(form, p.id), `  await ${box(p)}.fill(${lit(bad.value)});`] : fillLines(form);
  const body = [...head, ...pre, ...tap(trigger.id), ...fill, ...tap(submit.id)];
  if (!p || !bad) return [...body, `  await expect(app.getByTestId(${lit(firstPart(next)!)})).toExist();`, "});"];
  const shown = `  await expect(app.getByText(await msg(${lit(p.id)}, ${lit(bad.value)}, ${lit(bad.side)}))).toExist();`;
  const stay = `  await expect(app.getByTestId(${lit(firstPart(next)!)})).toHaveCount(0);`;
  const kept = bad.side === "server" ? [...tap(submit.id), shown, `  await expect(app.getByRole("alert")).toHaveCount(0); // not a generic send error`] : [];
  return [...body, shown, stay, ...kept, "});"];
}

export function emitValidationTest(model: Model): string | null {
  if (!hasValidation(model)) return null;
  const lines: string[] = [header("validation flow tests", model.title), `import { expect, open, test } from "one/test";`, `import { makeValidator } from "../forms/validator.ts";`, "",
    "const msg = async (id: string, value: string, side: \"client\" | \"server\") =>", "  (await makeValidator([id], side).validate({ [id]: value })).errors[id];"];
  for (const form of model.screens.filter((s) => s.form?.submit)) {
    const fields = partsOf(form).filter((p) => p.validate);
    for (const p of fields) for (const bad of badInputs(p)) lines.push(...(test(model, form, p, bad) ?? []));
    if (fields.length) lines.push(...(test(model, form, null, null) ?? []));
  }
  return lines.join("\n");
}
