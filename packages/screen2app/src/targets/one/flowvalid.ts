// Flow-test helpers for validated forms: a valid sample per validated field, and the lines that type them.
import type { Model, Part, Screen } from "../../core/model.ts";
import { isSchemaRef, type BuiltinRules } from "../../core/validate-types.ts";
import { lit } from "./jsx.ts";
import { validatedParts } from "./netvalid.ts";

const NUMERIC = /amount|price|number|qty|count/i;
const DATE = /date|day/i;

/** a value the part's rules accept. Schema names are opaque, so those are guessed from the names (documented limit). */
export function sampleFor(p: Part): string {
  const v = p.validate!;
  if (isSchemaRef(v)) {
    if (v.examples?.valid !== undefined) return v.examples.valid;
    const hint = `${v.schema} ${p.id} ${p.label}`;
    return DATE.test(hint) ? "2026-01-15" : NUMERIC.test(hint) ? "12.50" : "ok";
  }
  const r = v as BuiltinRules;
  if (r.enum?.length) return String(r.enum[0]);
  if (r.format === "date") return "2026-01-15";
  if (r.type === "number" || r.type === "integer") {
    const n = Math.max(r.minimum ?? 1, 1);
    return String(r.type === "integer" ? Math.ceil(n) : n);
  }
  return "ok".padEnd(r.minLength ?? 2, "o");
}

/** the textbox of a part, by its accessible name (the label) */
export const box = (p: Part): string => `app.getByRole("textbox", { name: ${lit(p.label)} })`;

/** lines that type valid values into every validated field of the screen, `except` left alone */
export const fillLines = (s: Screen, except?: string): string[] =>
  validatedParts(s).filter((p) => p.id !== except).map((p) => `  await ${box(p)}.fill(${lit(sampleFor(p))});`);

export const hasValidation = (m: Model): boolean => m.screens.some((s) => validatedParts(s).length > 0);
