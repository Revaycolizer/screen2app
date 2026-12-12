// Flag combinations the emitter refuses, with the message the user sees.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { generateToDir } from "../packages/screen2app/src/index.ts";
import { gen, schemasFile, tmp, withRules } from "./helpers/form-fixture.ts";
import { mkTmp } from "./helpers/tmp.ts";

const doc = () => withRules({ schema: "expense.amount" });
const SCHEMAS = `export default {\n  "expense.amount": 1,\n};\n`;

test("--validator standard-schema without --schemas errors", () => {
  assert.throws(() => gen(doc(), { validator: "standard-schema" }), /--validator standard-schema needs --schemas <file>/);
  assert.throws(() => gen(withRules({ required: true }), { validator: "standard-schema" }), /needs --schemas/);
});

test("--schemas file missing errors", () => {
  const schemas = join(tmp(), "nope.ts");
  assert.throws(() => gen(doc(), { validator: "standard-schema", schemas }), /--schemas file not found: .*nope\.ts/);
});

test("x-validate schema name not in the schemas file errors at generate time with field id", () => {
  const schemas = schemasFile(SCHEMAS);
  assert.throws(() => gen(withRules({ schema: "other" }), { validator: "standard-schema", schemas }), /x-validate on amt-field: schema "other"/);
  assert.ok(gen(doc(), { validator: "standard-schema", schemas }).files.has("validation/config.ts"));
});

test("schemas file of 101 lines errors with 'schemas file has 101 lines; max 100; split it' and writes nothing", () => {
  const long = (n: number) => `export default {\n"expense.amount": 1,\n${"// pad\n".repeat(n - 3)}};\n`;
  const out = join(mkTmp(join(process.env.TMPDIR ?? "/tmp", "form-")), "app");
  const o = { target: "one", pageSize: 2, extra: { validation: { validator: "standard-schema", schemas: schemasFile(long(101)) } } };
  assert.throws(() => generateToDir(doc(), out, o), /schemas file has 101 lines; max 100; split it/);
  assert.equal(existsSync(out), false);
  assert.ok(gen(doc(), { validator: "standard-schema", schemas: schemasFile(long(100)) }).files.has("validation/schemas.ts"));
  assert.deepEqual(readdirSync(join(out, "..")), []);
});

test("other flag mistakes: unknown validator, builtin with schemas, schema name under builtin", () => {
  assert.throws(() => gen(doc(), { validator: "joi" }), /--validator joi: use builtin or standard-schema/);
  assert.throws(() => gen(withRules({ required: true }), { validator: "builtin", schemas: schemasFile(SCHEMAS) }), /--schemas needs --validator standard-schema/);
  assert.throws(() => gen(doc(), { validator: "builtin" }), /x-validate on amt-field: a schema name needs --validator standard-schema/);
  assert.throws(() => gen(withRules({ required: true }), { validator: "standard-schema", schemas: schemasFile(SCHEMAS) }), /builtin rules need --validator builtin/);
});

test("a schemas file with a relative import errors (it is copied alone)", () => {
  const body = `import { x } from "./rules.ts";\nexport default { "expense.amount": 1 };\n`;
  assert.throws(() => gen(doc(), { validator: "standard-schema", schemas: schemasFile(body) }), /schemas file imports '\.\/rules\.ts': it is copied alone/);
});
