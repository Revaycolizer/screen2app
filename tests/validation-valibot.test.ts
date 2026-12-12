// valibot through the Standard Schema adapter: the same 8 cases as the other libraries.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fromStandardSchemas } from "../packages/validation/index.ts";
import schemas from "./schemas/valibot.ts";

const bind = { "amt-field": "expense.amount", "det-note": "expense.note", "det-date": "expense.date" };
const client = fromStandardSchemas(schemas as never, bind);
const server = fromStandardSchemas(schemas as never, bind, { side: "server" });
const good = { "amt-field": "12.50", "det-note": "lunch", "det-date": "2026-02-28" };
const errs = async (patch: object) => (await client.validate({ ...good, ...patch })).errors;

test("valibot: empty amount rejected", async () => assert.equal((await errs({ "amt-field": "" }))["amt-field"], "Required"));
test("valibot: negative amount", async () => assert.equal((await errs({ "amt-field": "-5" }))["amt-field"], "Must be greater than 0"));
test("valibot: non-numeric amount", async () => assert.equal((await errs({ "amt-field": "abc" }))["amt-field"], "Enter a number"));
test("valibot: bad date 2026-02-30", async () => assert.match((await errs({ "det-date": "2026-02-30" }))["det-date"], /valid date/));
test("valibot: 81-char note", async () => assert.equal((await errs({ "det-note": "x".repeat(81) }))["det-note"], "At most 80 characters"));
test("valibot: valid input ok", async () => assert.deepEqual(await client.validate(good), { ok: true, errors: {} }));
test("valibot: server schema rejects 2000000 that the client schema accepts", async () => {
  const v = { ...good, "amt-field": "2000000" };
  assert.equal((await client.validate(v)).ok, true);
  assert.equal((await server.validate(v)).errors["amt-field"], "Must be at most 1000000");
});
test("valibot: async refinement awaited", async () => {
  const { asyncUnique } = await import("./schemas/valibot.ts");
  const v = fromStandardSchemas({ u: asyncUnique }, { f: "u" });
  const pending = v.validate({ f: "taken" });
  assert.ok(pending instanceof Promise);
  assert.equal((await pending).errors.f, "Already used");
  assert.equal((await v.validate({ f: "free" })).ok, true);
});
