import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { compileDesign, makeAjv, readJson, root, SCHEMA_FILES } from "./fixtures/schema/ajv.ts";

const validate = compileDesign();
const designs = (dir: string) => readdirSync(join(root, dir), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => `${dir}/${e.name}/design.json`);

test("four schema files exist and are draft-07", () => {
  assert.deepEqual([...SCHEMA_FILES].sort(), ["design.schema.json", "item.schema.json", "theme.schema.json", "x-validate.schema.json"]);
  for (const f of SCHEMA_FILES) assert.equal(readJson("schemas", f).$schema, "http://json-schema.org/draft-07/schema#", f);
});

test("every schema file passes the draft-07 meta-schema", () => {
  const ajv = makeAjv();
  for (const f of SCHEMA_FILES) assert.equal(ajv.validateSchema(readJson("schemas", f)), true, `${f}: ${JSON.stringify(ajv.errors)}`);
});

for (const file of [...designs("examples"), ...designs("schemas/examples")]) {
  test(`${file} validates`, () => {
    assert.equal(validate(readJson(file)), true, JSON.stringify(validate.errors));
  });
}

test("three shipped examples are covered", () => {
  assert.deepEqual(designs("examples").sort(), ["examples/ledger/design.json", "examples/pantry/design.json", "examples/trailhead/design.json"]);
});

test("a `$schema` key on the design is accepted", () => {
  assert.equal(validate({ ...readJson("examples/pantry/design.json"), $schema: "../../schemas/design.schema.json" }), true);
});

test("ledger's three x-validate objects are real rules the schema checks", () => {
  const doc = readJson("examples/ledger/design.json");
  const rules = doc.groups.flatMap((g: any) => g.items).filter((i: any) => i["x-validate"]).map((i: any) => i["x-validate"]);
  assert.equal(rules.length, 3);
  assert.deepEqual(Object.keys(rules[0].server), ["maximum"]);
});
