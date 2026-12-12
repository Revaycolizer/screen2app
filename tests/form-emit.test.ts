// The validation files the generator adds (none without x-validate).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { design, gen, schemasFile, withRules } from "./helpers/form-fixture.ts";
import { list } from "./helpers/golden.ts";

const sha = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 16);
const rules = { required: true, type: "number", minimum: 0.01, server: { maximum: 1000000 } };
const SCHEMAS = `import { z } from "zod";\nexport default {\n  "expense.amount": z.coerce.number(),\n  "expense.amount.server": z.coerce.number().max(1e6),\n  note: z.string(),\n};\n`;
const refs = withRules({ schema: "expense.amount", serverSchema: "expense.amount.server" }, { "det-note": { schema: "note" } });

test("builtin: validation/config.ts has the rules, no package.json", () => {
  const { files } = gen(withRules(rules, { "det-note": { maxLength: 80 } }));
  const cfg = files.get("validation/config.ts")!;
  assert.match(cfg, /export const kind = "builtin"/);
  assert.match(cfg, /"amt-field": \{"required":true,"type":"number","minimum":0.01,"server":\{"maximum":1000000\}\}/);
  assert.match(cfg, /"det-note": \{"maxLength":80\}/);
  assert.ok(!files.has("package.json") && !files.has("validation/schemas.ts"));
});

test("standard-schema: schemas copied, package.json has pinned deps", () => {
  const schemas = schemasFile(SCHEMAS);
  const { files } = gen(refs, { validator: "standard-schema", schemas, deps: ["zod@4.6.7"] });
  assert.equal(files.get("validation/schemas.ts"), SCHEMAS);
  const pkg = JSON.parse(files.get("package.json")!);
  assert.deepEqual(pkg.dependencies, { zod: "4.6.7" });
  assert.equal(pkg.type, "module");
  const cfg = files.get("validation/config.ts")!;
  assert.match(cfg, /"amt-field": "expense.amount"/);
  assert.match(cfg, /serverBindings[^\n]*\n[^\n]*"amt-field": "expense.amount.server"/);
});

test("schemas names: quoted key found, unquoted key found, missing name errors with field id", () => {
  const schemas = schemasFile(SCHEMAS);
  const o = { validator: "standard-schema", schemas, deps: ["zod@4.6.7"] };
  assert.ok(gen(withRules({ schema: "expense.amount" }), o).files.has("validation/config.ts"));
  assert.ok(gen(withRules({ schema: "note" }), o).files.has("validation/config.ts"));
  assert.throws(() => gen(withRules({ schema: "nope" }), o), /x-validate on amt-field: schema "nope" is not a key of/);
  assert.throws(() => gen(withRules({ schema: "expense" }), o), /amt-field/, "a prefix of a key is not a key");
});

test("missing --deps for a bare import fails with the exact hint", () => {
  const schemas = schemasFile(SCHEMAS);
  assert.throws(() => gen(refs, { validator: "standard-schema", schemas }), /schemas file imports 'zod': add --deps zod@4.6.7/);
  assert.throws(() => gen(refs, { validator: "standard-schema", schemas, deps: ["zod"] }), /--deps zod: needs an exact version/);
  assert.throws(() => gen(refs, { validator: "standard-schema", schemas: schemasFile(SCHEMAS.replace("zod", "./local.ts")) }), /imports '\.\/local\.ts': it is copied alone/, "relative imports break the copy");
});

// content hash of the whole tree of each design without validation (pageSize 2) and its recorded path set
const TREE: Record<string, string> = { pantry: "f9f13cd9895ecbe5", trailhead: "e15c31d75034a57b", ledger: "d7b899ba75440e6e" };
test("no validation: file set identical to baseline manifest", () => {
  for (const [name, want] of Object.entries(TREE)) {
    const { files } = gen(design(name));
    assert.equal(sha([...files].map(([k, v]) => k + "\0" + v).join("\n")), want, name);
    if (name === "ledger") continue; // its file set is covered by the tree golden
    assert.deepEqual([...files.keys()].sort(), list(name), name);
  }
});

test("empty validation options on a design without x-validate add nothing", () => {
  assert.equal(gen(design(), {}).files.size, 103);
});
