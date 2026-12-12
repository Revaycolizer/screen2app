import { test } from "node:test";
import assert from "node:assert/strict";
import { compileDesign, readJson } from "./fixtures/schema/ajv.ts";

const validate = compileDesign();
type Want = { path: string; keyword: string; generator: boolean };
const dir = "tests/fixtures/schema/bad";
const expect: Record<string, Want> = readJson(dir, "expect.json");
const names = Object.keys(expect);

test("at least 12 bad fixtures", () => assert.ok(names.length >= 12, String(names.length)));

for (const name of names) {
  test(`bad/${name} is rejected at ${expect[name].path || "(root)"} by ${expect[name].keyword}`, () => {
    const want = expect[name];
    assert.equal(validate(readJson(dir, `${name}.json`)), false);
    // `if` is ajv's bookkeeping error for an if/then/else that failed; the cause is the other error
    const errs = (validate.errors ?? []).filter((e) => e.keyword !== "if");
    assert.ok(errs.some((e) => e.instancePath === want.path && e.keyword === want.keyword), JSON.stringify(errs));
    for (const e of errs) assert.ok(e.instancePath.startsWith(want.path), `unrelated error at ${e.instancePath}: ${e.keyword}`);
  });
}

test("the open-paren pattern fails the regex format check (ajv-formats is loaded)", () => {
  const e = (validate(readJson(dir, "pattern-open-paren.json")), validate.errors!);
  assert.ok(e.some((x) => x.keyword === "format" && x.params.format === "regex"));
});

test("unknown-keyword and server-in-server name the offending property", () => {
  validate(readJson(dir, "unknown-keyword-maxlen.json"));
  assert.equal(validate.errors!.find((e) => e.keyword === "additionalProperties")!.params.additionalProperty, "maxlen");
  validate(readJson(dir, "server-inside-server.json"));
  assert.equal(validate.errors!.find((e) => e.keyword === "additionalProperties")!.params.additionalProperty, "server");
});
