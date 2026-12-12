// Validation files of the generated app, only when a design holds `x-validate` (else nothing is added).
// Contract from the CLI: options.extra.validation = { validator?, schemas?: path, deps?: string[] }.
import type { Model, Part } from "../../core/model.ts";
import { isSchemaRef, type BuiltinRules, type SchemaRef } from "../../core/validate-types.ts";
import { header } from "./jsx.ts";
import { checkDeps, hasKey, packageJson, parseDeps, readSchemas } from "./validationfiles.ts";

export type ValidationOptions = { validator?: string; schemas?: string; deps?: string[] };

const fieldsOf = (m: Model): Part[] =>
  m.screens.flatMap((s) => s.nodes.flatMap((n) => (n.type === "group" ? n.parts : []))).filter((p) => p.validate);

const row = (id: string, v: unknown) => `  ${JSON.stringify(id)}: ${JSON.stringify(v)},`;

function builtin(model: Model, fields: Part[]): Map<string, string> {
  const lines = [header("builtin validation rules, by field part id", model.title), `import type { FieldRules } from "./builtin.ts";`, "",
    `export const kind = "builtin" as const;`, "export const rules: Record<string, FieldRules> = {",
    ...fields.map((p) => row(p.id, p.validate as BuiltinRules)), "};"];
  return new Map([["validation/config.ts", lines.join("\n")]]);
}

function standard(model: Model, fields: Part[], o: ValidationOptions): Map<string, string> {
  const text = readSchemas(o.schemas!);
  const deps = parseDeps(o.deps);
  checkDeps(text, deps);
  for (const p of fields) {
    const v = p.validate as SchemaRef;
    for (const name of [v.schema, v.serverSchema].filter((n): n is string => !!n)) {
      if (!hasKey(text, name)) throw new Error(`x-validate on ${p.id}: schema "${name}" is not a key of ${o.schemas}`);
    }
  }
  const bind = (pick: (v: SchemaRef) => string) => fields.map((p) => row(p.id, pick(p.validate as SchemaRef)));
  const lines = [header("Standard Schema bindings: field part id -> schema name", model.title), `import schemas from "./schemas.ts";`, "",
    `export const kind = "standard-schema" as const;`, "export { schemas };", "export const bindings: Record<string, string> = {", ...bind((v) => v.schema), "};",
    "export const serverBindings: Record<string, string> = {", ...bind((v) => v.serverSchema ?? v.schema), "};"];
  const files = new Map([["validation/config.ts", lines.join("\n")], ["validation/schemas.ts", text]]);
  if (Object.keys(deps).length) files.set("package.json", packageJson(model.title, deps));
  return files;
}

export function emitValidation(model: Model, o: ValidationOptions | undefined): Map<string, string> {
  const fields = fieldsOf(model);
  if (!o && !fields.length) return new Map();
  if (o?.validator !== undefined && !["builtin", "standard-schema"].includes(o.validator)) throw new Error(`--validator ${o.validator}: use builtin or standard-schema`);
  const refs = fields.filter((p) => isSchemaRef(p.validate!));
  const kind = o?.validator ?? (refs.length ? "standard-schema" : "builtin");
  if (kind === "standard-schema" && !o?.schemas) throw new Error("--validator standard-schema needs --schemas <file>");
  if (kind === "builtin" && o?.schemas) throw new Error("--schemas needs --validator standard-schema");
  const mismatch = fields.find((p) => isSchemaRef(p.validate!) !== (kind === "standard-schema"));
  if (mismatch) throw new Error(`x-validate on ${mismatch.id}: ${kind === "builtin" ? "a schema name needs --validator standard-schema" : "builtin rules need --validator builtin"}`);
  if (!fields.length) return new Map();
  return kind === "builtin" ? builtin(model, fields) : standard(model, fields, o!);
}
