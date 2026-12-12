// Validated form screens: a ValidatedForm instead of FormScope, and ValidField for the validated inputs.
import type { Screen } from "../../core/model.ts";
import { lit } from "./jsx.ts";
import { validatedParts } from "./netvalid.ts";

/** folder (under the app root) a ui component file is imported from */
export const uiDir = (file: string): string => (file === "ValidField" ? "forms" : "ui");

/** null when the screen has no x-validate; else its imports and the body wrapped in a ValidatedForm */
export function validatedForm(s: Screen, body: string[], errorText: string): { imports: string[]; inner: string[] } | null {
  const fields = validatedParts(s).map((p) => p.id);
  if (!fields.length) return null;
  if (!s.form?.submit) throw new Error(`invalid design:\n  - x-validate on ${fields[0]}: screen "${s.id}" has no submit button, so nothing would validate`);
  return {
    imports: [`import { ValidatedForm } from "../forms/ValidatedForm.tsx";`],
    inner: [`      <ValidatedForm action={${lit(`/api/forms/${s.ident}`)}} fields={${JSON.stringify(fields)}} errorText={${lit(errorText)}}>`, ...body.map((l) => "  " + l), "      </ValidatedForm>"],
  };
}
