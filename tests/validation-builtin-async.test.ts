// Messages and async-capable use of validators.
import { test } from "node:test";
import assert from "node:assert/strict";
import { check, createBuiltin, type Validator } from "../packages/validation/index.ts";

test("messages override the default text per keyword", async () => {
  const v = createBuiltin({ f: { required: true, maximum: 5, type: "number", messages: { required: "Amount needed", maximum: "Too big ({maximum} max)" } } });
  assert.equal((await check(v, {})).errors.f, "Amount needed");
  assert.equal((await check(v, { f: "9" })).errors.f, "Too big (5 max)");
  assert.equal((await check(v, { f: "x" })).errors.f, "Enter a number", "other keywords keep defaults");
});

test("default messages are plain English with the limit interpolated", async () => {
  const v = createBuiltin({ f: { minLength: 4 } });
  assert.equal((await check(v, { f: "ab" })).errors.f, "At least 4 characters");
});

test("validate may return a Promise and check() awaits it", async () => {
  const v: Validator = { validate: () => new Promise((r) => setTimeout(() => r({ ok: false, errors: { f: "late" } }), 5)) };
  assert.deepEqual(await check(v, {}), { ok: false, errors: { f: "late" } });
});

test("a throwing validator becomes a rejected promise, not a swallowed ok", async () => {
  const sync: Validator = { validate: () => { throw new Error("boom"); } };
  const async_: Validator = { validate: async () => { throw new Error("later boom"); } };
  await assert.rejects(check(sync, {}), /boom/);
  await assert.rejects(check(async_, {}), /later boom/);
});
