// T5: the form endpoint validates with the server rules, before the replay lookup; the generated validator is run for real.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { generateToDir } from "../packages/screen2app/src/index.ts";
import { gen, schemasFile, tmp, withRules } from "./helpers/form-fixture.ts";

const rules = { required: true, type: "number", maximum: 99999999, server: { maximum: 1000000 } };
const made: string[] = [];
after(() => made.forEach((d) => rmSync(d, { recursive: true, force: true })));

async function app(doc: unknown, validation?: object) {
  const out = join(tmp(), "app");
  made.push(dirname(out));
  generateToDir(doc, out, { target: "one", pageSize: 2, extra: validation ? { validation } : {} });
  return (await import(join(out, "forms/validator.ts"))) as typeof import("../packages/screen2app/src/targets/one/runtime/forms/validator.ts");
}

test("endpoint calls rejectInvalid before the replay lookup", () => {
  const { files } = gen(withRules(rules, { "det-note": { maxLength: 80 } }));
  for (const id of ["AddAmountScreen", "AddDetailsScreen"]) {
    const t = files.get(`routes/api/forms/${id}+api.ts`)!;
    assert.ok(t.indexOf("rejectInvalid(validator, text)") > 0 && t.indexOf("rejectInvalid(validator") < t.indexOf("saved.get(key)"), id);
    assert.match(t, /makeValidator\(\[[^\]]+\], "server"\)/);
  }
  assert.match(files.get("routes/api/forms/AddAmountScreen+api.ts")!, /\["amt-field"\]/);
  assert.doesNotMatch(files.get("routes/api/forms/AddInvalidScreen+api.ts")!, /rejectInvalid/, "a form without x-validate keeps the old endpoint");
});

test("server schema/side server used (builtin: server.maximum; standard-schema: serverSchema)", async () => {
  const b = await app(withRules(rules));
  assert.equal((await b.makeValidator(["amt-field"], "client").validate({ "amt-field": "2000000" })).ok, true);
  const bad = await b.makeValidator(["amt-field"], "server").validate({ "amt-field": "2000000" });
  assert.deepEqual(bad.errors, { "amt-field": "Must be at most 1000000" });
  const std = (max: number) => `const s = (max: number) => ({ "~standard": { version: 1, vendor: "fake", validate: (v: unknown) => (Number(v) <= max ? { value: v } : { issues: [{ message: "max " + max }] }) } });\nexport default { "amt": s(1e8), "amt.server": s(${max}) };\n`;
  const o = { validator: "standard-schema", schemas: schemasFile(std(1e6)) };
  const s = await app(withRules({ schema: "amt", serverSchema: "amt.server" }), o);
  assert.equal((await s.makeValidator(["amt-field"], "client").validate({ "amt-field": "2000000" })).ok, true);
  assert.deepEqual((await s.makeValidator(["amt-field"], "server").validate({ "amt-field": "2000000" })).errors, { "amt-field": "max 1000000" });
});

test("only the fields of the form are validated (another screen's required field does not block)", async () => {
  const v = await app(withRules(rules, { "det-note": { required: true } }));
  assert.equal((await v.makeValidator(["amt-field"], "server").validate({ "amt-field": "5" })).ok, true);
  assert.deepEqual((await v.makeValidator(["det-note"], "server").validate({ "det-note": "" })).errors, { "det-note": "Required" });
});
