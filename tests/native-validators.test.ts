// One schemas file mixing Zod, Valibot and ArkType, generated under the native flag and run.
import assert from "node:assert/strict";
import { existsSync, readFileSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { generateToDir } from "../packages/screen2app/src/index.ts";
import { withRules } from "./helpers/form-fixture.ts";
import { NATIVE } from "./helpers/native.ts";
import { mkTmp } from "./helpers/tmp.ts";

const root = new URL("..", import.meta.url).pathname;
const mixed = join(root, "tests/schemas/mixed.ts");
const pins = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).devDependencies;
const deps = ["zod", "valibot", "arktype"].map((n) => `${n}@${pins[n]}`);
const doc = withRules({ schema: "expense.amount", serverSchema: "expense.amount.server" }, { "det-note": { schema: "expense.note" }, "det-date": { schema: "expense.date" } });
const out = join(mkTmp(join(process.env.TMPDIR ?? "/tmp", "nv-")), "app");
const validation = { validator: "standard-schema", schemas: mixed, deps };
const ids = ["amt-field", "det-note", "det-date"];
const good = { "amt-field": "12.50", "det-note": "lunch", "det-date": "2026-02-28" };
type V = { makeValidator(f: string[], side: string): { validate(v: object): Promise<{ ok: boolean; errors: Record<string, string> }> } };
let mod: Promise<V> | undefined;
const load = () => {
  if (!mod) {
    generateToDir(doc, out, { target: "one", pageSize: 2, extra: { native: NATIVE, validation } });
    symlinkSync(join(root, "node_modules"), join(out, "node_modules"));
    mod = import(join(out, "forms/validator.ts")) as Promise<V>;
  }
  return mod;
};

test("the native tree carries the schemas file byte for byte, the three deps and the problem tap", () => {
  void load();
  assert.equal(readFileSync(join(out, "validation/schemas.ts"), "utf8"), readFileSync(mixed, "utf8"));
  const pkg = JSON.parse(readFileSync(join(out, "package.json"), "utf8"));
  const all = { ...pkg.dependencies, ...pkg.devDependencies };
  for (const d of deps) assert.equal(all[d.split("@")[0]], d.split("@")[1]);
  assert.ok(existsSync(join(out, "net.ts")));
  assert.match(readFileSync(join(out, "net.ts"), "utf8"), /tap/);
});

test("each library rejects its own field and the good object passes", async () => {
  const v = (await load()).makeValidator(ids, "client");
  const bad = await v.validate({ "amt-field": "abc", "det-note": "x".repeat(81), "det-date": "2026-02-30" });
  assert.equal(bad.ok, false);
  assert.deepEqual(Object.keys(bad.errors).sort(), [...ids].sort());
  assert.deepEqual(await v.validate(good), { ok: true, errors: {} });
});

test("the server schema is stricter than the client schema", async () => {
  const m = await load();
  const big = { ...good, "amt-field": "2000000" };
  assert.equal((await m.makeValidator(ids, "client").validate(big)).ok, true);
  const s = await m.makeValidator(ids, "server").validate(big);
  assert.deepEqual(Object.keys(s.errors), ["amt-field"]);
});

test("two parallel runs give the same answer", async () => {
  const v = (await load()).makeValidator(ids, "client");
  const input = { ...good, "det-date": "2026-13-01" };
  const [a, b] = await Promise.all([v.validate(input), v.validate(input)]);
  assert.deepEqual(a, b);
  assert.deepEqual(Object.keys(a.errors), ["det-date"]);
});
