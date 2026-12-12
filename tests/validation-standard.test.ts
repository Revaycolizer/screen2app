// Standard Schema adapter with fake schema objects (no libraries), plus the version pin check.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fromStandardSchemas, type StandardSchemaV1 } from "../packages/validation/index.ts";

type Issue = { message: string; path?: ReadonlyArray<PropertyKey | { key: PropertyKey }> };
const fake = (fn: (v: unknown) => Issue[] | Promise<Issue[]>): StandardSchemaV1 => ({
  "~standard": { version: 1, vendor: "fake", validate: (v) => { const r = fn(v); return r instanceof Promise ? r.then((issues) => ({ issues })) : { issues: r }; } },
});
const bad = (m: string, ...more: string[]) => fake(() => [{ message: m }, ...more.map((x) => ({ message: x }))]);
const ok = fake(() => []);

test("maps first issue per field", async () => {
  const r = await fromStandardSchemas({ a: bad("first", "second") }, { f: "a" }).validate({ f: 1 });
  assert.deepEqual(r, { ok: false, errors: { f: "first" } });
});

test("path segments as {key}", async () => {
  const form = fake(() => [{ message: "m1", path: [{ key: "x" }] }, { message: "m2", path: ["y", "z"] }, { message: "m3", path: [7] }]);
  const r = await fromStandardSchemas({ $form: form }, {}).validate({});
  assert.deepEqual(r.errors, { x: "m1", y: "m2", 7: "m3" });
});

test("async validate result is awaited", async () => {
  const late = fake(() => new Promise((res) => setTimeout(() => res([{ message: "late" }]), 5)));
  assert.equal((await fromStandardSchemas({ a: late }, { f: "a" }).validate({})).errors.f, "late");
});

test("unknown schema name throws at construction with the name", () => {
  assert.throws(() => fromStandardSchemas({}, { f: "expense.nope" }), /expense\.nope/);
});

test("issues with no path land on _form", async () => {
  const r = await fromStandardSchemas({ $form: bad("whole form") }, {}).validate({});
  assert.deepEqual(r.errors, { _form: "whole form" });
});

test("one failing schema does not hide other fields", async () => {
  const r = await fromStandardSchemas({ a: bad("A"), b: ok, c: bad("C") }, { x: "a", y: "b", z: "c" }).validate({});
  assert.deepEqual(r.errors, { x: "A", z: "C" });
});

test("side server prefers <name>.server; a field error beats a $form error on the same key", async () => {
  const map = { a: ok, "a.server": bad("server rule"), $form: fake(() => [{ message: "form", path: ["f"] }]) };
  assert.equal((await fromStandardSchemas(map, { f: "a" }).validate({})).errors.f, "form");
  assert.equal((await fromStandardSchemas(map, { f: "a" }, { side: "server" }).validate({})).errors.f, "server rule");
});

test("root devDependencies pin zod, valibot, arktype exactly and each schema exposes ~standard.validate", async () => {
  const pkg = { dependencies: JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).devDependencies };
  for (const [lib, v] of Object.entries({ zod: "4.6.7", valibot: "1.6.0", arktype: "3.0.6" })) assert.equal(pkg.dependencies[lib], v, lib);
  for (const lib of ["zod", "valibot", "arktype"]) {
    const std = (await import(`./schemas/${lib}.ts`)).default["expense.amount"]["~standard"];
    assert.equal(typeof std.validate, "function", lib);
    assert.equal(std.version, 1, lib);
    assert.equal(std.vendor, lib);
    const real = JSON.parse(readFileSync(new URL(`../node_modules/${lib}/package.json`, import.meta.url), "utf8"));
    assert.equal(real.version, pkg.dependencies[lib], `${lib} installed version equals the pin`);
  }
});
