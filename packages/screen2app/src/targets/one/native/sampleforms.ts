// The in-app form routes of the native sample backend: one per form screen, same path as the +api.ts route.
import type { Model } from "../../../core/model.ts";
import { lit } from "../jsx.ts";
import { validatedParts } from "../netvalid.ts";

const CHECK = (fields: string[]) =>
  `check: async (v) => { const r = await makeValidator(${JSON.stringify(fields)}, "server").validate(v); return r.ok ? null : { body: problemBody(r.errors) }; }`;

/** the import lines and route entries for the form screens of `model`; both empty when there is no form */
export function formRoutes(model: Model): { imports: string[]; entries: string[] } {
  const forms = model.screens.filter((s) => s.form);
  if (!forms.length) return { imports: [], entries: [] };
  const validated = forms.some((s) => validatedParts(s).length > 0);
  return {
    imports: [
      `import { createFormRoute } from "./sampleForm.ts";`, `import { createReplay } from "../forms/capped.ts";`,
      ...(validated ? [`import { makeValidator } from "../forms/validator.ts";`, `import { problemBody } from "../validation/index.ts";`] : []),
    ],
    entries: forms.map((s) => {
      const fields = validatedParts(s).map((p) => p.id);
      return `  ${lit(`/api/forms/${s.ident}`)}: createFormRoute({ replay: createReplay()${fields.length ? `, ${CHECK(fields)}` : ""} }),`;
    }),
  };
}
