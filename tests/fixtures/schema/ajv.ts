// Shared by tests/schema-*.test.ts: one strict Ajv with the four schema files registered by file name.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { Ajv } from "ajv";
import addFormats from "ajv-formats";

export const root = new URL("../../..", import.meta.url).pathname;
export const readJson = (...p: string[]): any => JSON.parse(readFileSync(join(root, ...p), "utf8"));
export const SCHEMA_FILES = readdirSync(join(root, "schemas")).filter((f) => f.endsWith(".schema.json"));

export function makeAjv() {
  const ajv = new Ajv({ strict: true, allErrors: true });
  addFormats(ajv);   // without it `format: "regex"` is an unknown format and compile throws
  for (const f of SCHEMA_FILES) if (f !== "design.schema.json") ajv.addSchema(readJson("schemas", f), f);
  return ajv;
}
export const compileDesign = () => makeAjv().compile(readJson("schemas", "design.schema.json"));
