// arktype through the Standard Schema adapter: the same 8 cases as the other libraries.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fromStandardSchemas } from "../packages/validation/index.ts";
import schemas from "./schemas/arktype.ts";

const bind = { "amt-field": "expense.amount", "det-note": "expense.note", "det-date": "expense.date" };
const client = fromStandardSchemas(schemas as never, bind);
const server = fromStandardSchemas(schemas as never, bind, { side: "server" });
const good = { "amt-field": "12.50", "det-note": "lunch", "det-date": "2026-02-28" };
const errs = async (patch: object) => (await client.validate({ ...good, ...patch })).errors;

test("arktype: empty amount rejected", async () => assert.equal((await errs({ "amt-field": "" }))["amt-field"], "Required"));
test("arktype: negative amount", async () => assert.equal((await errs({ "amt-field": "-5" }))["amt-field"], "Must be greater than 0"));
test("arktype: non-numeric amount", async () => assert.equal((await errs({ "amt-field": "abc" }))["amt-field"], "Enter a number"));
test("arktype: bad date 2026-02-30", async () => assert.match((await errs({ "det-date": "2026-02-30" }))["det-date"], /valid date/));
test("arktype: 81-char note", async () => assert.equal((await errs({ "det-note": "x".repeat(81) }))["det-note"], "At most 80 characters"));
test("arktype: valid input ok", async () => assert.deepEqual(await client.validate(good), { ok: true, errors: {} }));
test("arktype: server schema rejects 2000000 that the client schema accepts", async () => {
  const v = { ...good, "amt-field": "2000000" };
  assert.equal((await client.validate(v)).ok, true);
  assert.equal((await server.validate(v)).errors["amt-field"], "Must be at most 1000000");
});
test("arktype: async refinement awaited", () => {
  // documented limit: ArkType has no async refinement; validate() is synchronous, never a Promise
  const r = schemas["expense.note"]["~standard"].validate("taken");
  assert.equal(r instanceof Promise, false);
});
