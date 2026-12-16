import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { generate } from "../packages/screen2app/src/index.ts";
import { compileDesign, readJson, root } from "./fixtures/schema/ajv.ts";

test("a design with a `$schema` key validates, generates the same files, and the key is not an error", () => {
  const plain = readJson("examples/ledger/design.json");
  const keyed = { $schema: "../../schemas/design.schema.json", ...plain };
  assert.equal(existsSync(join(root, "examples/ledger", keyed.$schema)), true, "the relative path points at the schema");
  const validate = compileDesign();
  assert.equal(validate(keyed), true, JSON.stringify(validate.errors));
  const a = generate(plain, { target: "one", pageSize: 2 }).files;
  const b = generate(keyed, { target: "one", pageSize: 2 }).files;
  assert.deepEqual([...b.keys()], [...a.keys()]);
  for (const [k, v] of a) assert.equal(b.get(k), v, k);
});
