// The Validator interface: check() normalizes sync and async validators.
import { test } from "node:test";
import assert from "node:assert/strict";
import { check, toResult, type Validator } from "../packages/validation/index.ts";

test("check() normalizes sync and async validators to a Result", async () => {
  const sync: Validator = { validate: () => ({ ok: false, errors: { a: "bad" } }) };
  const later: Validator = { validate: async () => ({ ok: true, errors: {} }) };
  assert.deepEqual(await check(sync, {}), { ok: false, errors: { a: "bad" } });
  assert.deepEqual(await check(later, {}), { ok: true, errors: {} });
});

test("ok is true iff errors is empty", async () => {
  assert.equal(toResult({}).ok, true);
  assert.equal(toResult({ x: "no" }).ok, false);
  const liar: Validator = { validate: () => ({ ok: true, errors: { x: "no" } }) };
  assert.equal((await check(liar, {})).ok, false, "a validator claiming ok with errors is corrected");
});
