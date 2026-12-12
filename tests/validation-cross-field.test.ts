// The $form schema: a cross-field rule lands on the date field, per library.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fromStandardSchemas } from "../packages/validation/index.ts";

for (const lib of ["zod", "valibot", "arktype"]) {
  test(`$form rule fails on the date field per library: ${lib}`, async () => {
    const schemas = (await import(`./schemas/${lib}.ts`)).default;
    const v = fromStandardSchemas(schemas, { "det-note": "expense.note" });
    const bad = await v.validate({ "det-note": "lunch", "det-date": "" });
    assert.deepEqual(bad, { ok: false, errors: { "det-date": "Date required when a note is given" } });
    assert.equal((await v.validate({ "det-note": "lunch", "det-date": "2026-02-28" })).ok, true);
    assert.equal((await v.validate({ "det-note": "", "det-date": "" })).ok, true, "no note, no date needed");
  });
}
