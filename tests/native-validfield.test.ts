// The Android validated field: blur through the input's own handler, keyboard from the field's rule.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { generate } from "../packages/screen2app/src/index.ts";
import { inputModeFor } from "../packages/screen2app/src/targets/one/runtime/native/lib/inputKind.ts";
import { withRules } from "./helpers/form-fixture.ts";
import { example, NATIVE } from "./helpers/native.ts";
import { mkTmp } from "./helpers/tmp.ts";

const runtime = new URL("../packages/screen2app/src/targets/one/runtime/", import.meta.url);
const KEY = "forms/ValidField.tsx";
const web = readFileSync(new URL(KEY, runtime), "utf8");
const file = readFileSync(new URL("native/forms/ValidField.replace.tsx", runtime), "utf8");
const root = new URL("..", import.meta.url).pathname;
const pins = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).devDependencies;
const deps = ["zod", "valibot", "arktype"].map((n) => `${n}@${pins[n]}`);
const files = (validation: object, doc: unknown = example("ledger")) => generate(doc, { target: "one", pageSize: 2, extra: { native: NATIVE, validation } }).files;

test("the keyboard follows the sign: a rule that allows negatives gets the text pad", () => {
  const cases: [Parameters<typeof inputModeFor>[0] | { type: string; minimum: unknown }, string | undefined][] = [
    [{ type: "number", minimum: 0.01 }, "decimal"],
    [{ type: "number", minimum: 0 }, "decimal"],
    [{ type: "number", minimum: -5 }, undefined],
    [{ type: "number" }, undefined],
    [{ type: "number", maximum: -1 }, undefined],
    [{ type: "integer", minimum: 0 }, "numeric"],
    [{ type: "integer", minimum: -1 }, undefined],
    [{ type: "integer" }, undefined],
    [{ type: "number", minimum: "x" }, undefined],
    [{ format: "date" }, undefined],
    [{ type: "string" }, undefined],
    [undefined, undefined],
  ];
  for (const [rule, want] of cases) assert.equal(inputModeFor(rule as never), want, JSON.stringify(rule));
});

test("the override validates from the input's own onBlur, with no wrapper element", () => {
  assert.match(file, /<TextField[^>]*onBlur=\{\(\) => void valid\.blur\(/);
  assert.ok(!file.includes('display: "contents"'));
});

test("the override imports the same siblings as the web field plus the keyboard helper", () => {
  const from = (s: string) => [...s.matchAll(/from "([^"]+)"/g)].map((m) => m[1]).sort();
  assert.deepEqual(from(file), [...from(web), "../native/inputKind.ts", "../validation/config.ts"].sort());
});

test("a builtin ledger's rules pick the keyboard per field", () => {
  const dir = mkTmp(join(process.env.TMPDIR ?? "/tmp", "vf-"));
  writeFileSync(join(dir, "config.ts"), files({ validator: "builtin" }).get("validation/config.ts")!);
  return import(join(dir, "config.ts")).then((config: { rules: Record<string, { type?: string; format?: string; minimum?: number }> }) => {
    assert.equal(config.rules["amt-field"].type, "number");
    assert.equal(config.rules["amt-field"].minimum, 0.01);
    assert.equal(inputModeFor(config.rules["amt-field"]), "decimal");
    assert.equal(inputModeFor(config.rules["det-note"]), undefined);
  });
});

test("a standard-schema config has no rules export, and the override reads it by namespace", () => {
  const schemas = join(root, "tests/schemas/mixed.ts");
  const doc = withRules({ schema: "expense.amount" }, { "det-note": { schema: "expense.note" }, "det-date": { schema: "expense.date" } });
  const config = files({ validator: "standard-schema", schemas, deps }, doc).get("validation/config.ts")!;
  assert.ok(!/export const rules\b/.test(config));
  assert.match(file, /import \* as config from "\.\.\/validation\/config\.ts"/);
  assert.ok(!/import \{[^}]*\brules\b[^}]*\} from/.test(file));
});

test("at most 14 lines differ from the web field", () => {
  const a = web.split("\n"), b = file.split("\n");
  const only = (x: string[], y: string[]) => x.filter((l) => !y.includes(l)).length;
  assert.ok(only(a, b) + only(b, a) <= 14, `${only(a, b)} + ${only(b, a)}`);
});
