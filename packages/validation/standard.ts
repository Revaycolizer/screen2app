// Adapter for any Standard Schema v1 library (Zod, Valibot, ArkType...): only `~standard.validate` is used.
import { newErrors, toResult, type Validator, type Values } from "./types.ts";
import { pathKey, type Issue } from "./issues.ts";

export type StandardResult = { value?: unknown; issues?: ReadonlyArray<Issue> };
export interface StandardSchemaV1 {
  readonly "~standard": { readonly version: 1; readonly vendor: string; validate(v: unknown): StandardResult | Promise<StandardResult> };
}

export const FORM = "$form";
export const FORM_KEY = "_form";

/**
 * map: schema name -> schema. bindings: field -> schema name. On side "server" a schema named `<name>.server`
 * wins when present. A `$form` schema (if in map) runs on the whole values object (cross-field rules).
 */
export function fromStandardSchemas(
  map: Record<string, StandardSchemaV1>,
  bindings: Record<string, string>,
  opts: { side?: "client" | "server" } = {},
): Validator {
  const pick = (name: string) => (opts.side === "server" && map[`${name}.server`]) || map[name];
  const bound = Object.entries(bindings).map(([field, name]) => {
    const schema = pick(name);
    if (!schema) throw new Error(`unknown schema name "${name}" (field "${field}")`);
    return { field, schema };
  });
  const run = async (s: StandardSchemaV1, v: unknown) => (await s["~standard"].validate(v)).issues ?? [];
  return {
    async validate(values: Values) {
      const errors = newErrors();
      let seen = false;
      await Promise.all(bound.map(async ({ field, schema }) => {
        const [first] = await run(schema, Object.hasOwn(values, field) ? values[field] : undefined);
        if (first) { seen = true; errors[field] = first.message; }
      }));
      if (map[FORM]) {
        for (const issue of await run(map[FORM], values)) {
          const key = pathKey(issue) ?? FORM_KEY;
          seen = true;
          if (!Object.hasOwn(errors, key)) errors[key] = issue.message;
        }
      }
      return toResult(errors, !seen);
    },
  };
}
