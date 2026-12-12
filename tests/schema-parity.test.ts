import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { KEYWORDS } from "../packages/screen2app/src/core/validate-types.ts";
import { parseDesign } from "../packages/screen2app/src/index.ts";
import { readJson, root } from "./fixtures/schema/ajv.ts";

const xv = readJson("schemas", "x-validate.schema.json").definitions;
const keys = (o: any) => Object.keys(o.properties).sort();

test("builtin keywords equal KEYWORDS of validate-types.ts; server holds all but `server`", () => {
  assert.deepEqual(keys(xv.builtin), [...KEYWORDS].sort());
  assert.deepEqual(keys(xv.serverRules), KEYWORDS.filter((k) => k !== "server").sort());
});

test("type enum is number, integer, string", () => {
  assert.deepEqual(xv.builtin.properties.type.enum, ["number", "integer", "string"]);
});

test("schema-name form has schema, serverSchema, examples{valid, invalid}", () => {
  assert.deepEqual(keys(xv.schemaRef), ["examples", "schema", "serverSchema"]);
  assert.deepEqual(keys(xv.schemaRef.properties.examples), ["invalid", "valid"]);
});

const expect: Record<string, { path: string; generator: boolean }> = readJson("tests/fixtures/schema/bad/expect.json");
for (const [name, want] of Object.entries(expect)) {
  test(`parseDesign agrees on bad/${name}: ${want.generator ? "rejects" : "accepts (the schema is stricter)"}`, () => {
    const run = () => parseDesign(readJson("tests/fixtures/schema/bad", `${name}.json`));
    if (want.generator) assert.throws(run); else assert.doesNotThrow(run);
  });
}

test("every x-validate fixture is also rejected by the generator", () => {
  for (const [name, want] of Object.entries(expect)) if (want.path.includes("x-validate")) assert.equal(want.generator, true, name);
});
