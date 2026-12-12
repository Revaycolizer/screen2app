// Builtin adapter: keyword semantics.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createBuiltin, type FieldRules } from "../packages/validation/index.ts";

const run = (rule: FieldRules, value: unknown, side?: "client" | "server") =>
  createBuiltin({ f: rule }, { side }).validate({ f: value }) as { ok: boolean; errors: Record<string, string> };

test("required rejects empty and whitespace", () => {
  for (const v of ["", "   ", undefined, null]) assert.equal(run({ required: true }, v).errors.f, "Required");
  assert.equal(run({ required: true }, "x").ok, true);
});

test("type number rejects abc, 1e3, 0x10, -, empty stays absent", () => {
  for (const v of ["abc", "1e3", "0x10", "-", "Infinity", "1,5"]) assert.equal(run({ type: "number" }, v).errors.f, "Enter a number", v);
  for (const v of ["12", " 12.50 ", "-3", ".5", 7]) assert.equal(run({ type: "number" }, v).ok, true, String(v));
  assert.equal(run({ type: "number" }, "").ok, true);
  assert.equal(run({ type: "integer" }, "1.5").ok, false);
});

test("negative amount rejected by minimum", () => {
  const r = { type: "number" as const, minimum: 0.01, maximum: 100 };
  assert.equal(run(r, "-5").errors.f, "Must be at least 0.01");
  assert.equal(run(r, "100.5").errors.f, "Must be at most 100");
  assert.equal(run(r, "100").ok, true);
});

test("minLength/maxLength count characters", () => {
  assert.equal(run({ maxLength: 2 }, "😀😀").ok, true, "two emoji are two characters");
  assert.equal(run({ maxLength: 2 }, "abc").errors.f, "At most 2 characters");
  assert.equal(run({ minLength: 3 }, "ab").errors.f, "At least 3 characters");
});

test("pattern", () => {
  assert.equal(run({ pattern: "^[A-Z]{3}$" }, "ABC").ok, true);
  assert.equal(run({ pattern: "^[A-Z]{3}$" }, "abc").errors.f, "Invalid format");
  assert.throws(() => createBuiltin({ f: { pattern: "(" } }), SyntaxError, "invalid regex throws at construction");
});

test("enum", () => {
  assert.equal(run({ enum: ["a", 2] }, "a").ok, true);
  assert.equal(run({ enum: ["a", 2] }, "2").ok, true);
  assert.equal(run({ enum: ["a"] }, "z").errors.f, "Choose one of the allowed values");
});

test("format date accepts 2026-02-28 rejects 2026-02-30 and 12/05/2026", () => {
  assert.equal(run({ format: "date" }, "2026-02-28").ok, true);
  assert.equal(run({ format: "date" }, "2024-02-29").ok, true);
  assert.equal(run({ format: "date" }, "2026-02-30").ok, false);
  assert.equal(run({ format: "date" }, "12/05/2026").ok, false);
});

test("first failing keyword wins", () => {
  const r = { required: true, type: "number" as const, minimum: 10 };
  assert.equal(run(r, "").errors.f, "Required");
  assert.equal(run(r, "x").errors.f, "Enter a number");
  assert.equal(run(r, "5").errors.f, "Must be at least 10");
});

test("absent optional field passes", () => {
  assert.deepEqual(run({ type: "number", minimum: 5, format: "date" }, undefined), { ok: true, errors: {} });
});

test("side server applies server overrides only on the server", () => {
  const r = { type: "number" as const, maximum: 99_999_999, server: { maximum: 1_000_000 } };
  assert.equal(run(r, "2000000", "client").ok, true);
  assert.equal(run(r, "2000000", "server").errors.f, "Must be at most 1000000");
});
