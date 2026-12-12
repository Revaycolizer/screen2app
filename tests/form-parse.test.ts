// x-validate reaches the model; designs without it give the model they gave before.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { parseDesign } from "../packages/screen2app/src/index.ts";
import { design, item, withRules } from "./helpers/form-fixture.ts";

const parts = (m: ReturnType<typeof parseDesign>) =>
  m.screens.flatMap((s) => s.nodes.flatMap((n) => (n.type === "group" ? n.parts : [])));
const sha = (m: unknown) => createHash("sha256").update(JSON.stringify(m)).digest("hex").slice(0, 16);

test("x-validate is carried to the part", () => {
  const rules = { required: true, type: "number", minimum: 0.01, server: { maximum: 1000000 } };
  const m = parseDesign(withRules(rules, { "det-note": { maxLength: 80 }, "det-date": { schema: "d", serverSchema: "d.server" } }));
  const by = new Map(parts(m).map((p) => [p.id, p]));
  assert.deepEqual(by.get("amt-field")!.validate, rules);
  assert.deepEqual(by.get("det-note")!.validate, { maxLength: 80 });
  assert.deepEqual(by.get("det-date")!.validate, { schema: "d", serverSchema: "d.server" });
});

test("a part without x-validate has no validate key at all", () => {
  const m = parseDesign(withRules({ required: true }));
  const plain = parts(m).filter((p) => p.id !== "amt-field");
  assert.ok(plain.length > 10);
  assert.ok(plain.every((p) => !Object.hasOwn(p, "validate")));
});

test("unknown keyword rejected with the part id", () => {
  assert.throws(() => parseDesign(withRules({ minimun: 1 })), /x-validate on amt-field: unknown keyword "minimun"/);
  assert.throws(() => parseDesign(withRules({ server: { server: {} } })), /x-validate on amt-field: unknown keyword "server\.server"/);
  assert.throws(() => parseDesign(withRules({ schema: "a", required: true })), /x-validate on amt-field: unknown keyword "required"/);
});

test("bad values and non-text fields are rejected with the part id", () => {
  assert.throws(() => parseDesign(withRules({ type: "date" })), /x-validate on amt-field: type must be/);
  assert.throws(() => parseDesign(withRules({ minimum: "1" })), /x-validate on amt-field: minimum must be a number/);
  assert.throws(() => parseDesign(withRules({ pattern: "(" })), /x-validate on amt-field: pattern must be a valid/);
  assert.throws(() => parseDesign(withRules("required")), /x-validate on amt-field: must be an object/);
  const doc = design();
  item(doc, "amt-field")["x-validate"] = undefined;
  const btn = doc.groups.flatMap((g) => g.items).find((i) => i.kind === "button")!;
  btn["x-validate"] = { required: true };
  assert.throws(() => parseDesign(doc), new RegExp(`x-validate on ${btn.id}: only a textField`));
});

// sha256/16 of JSON.stringify(model) taken from the generator before x-validate existed (pageSize irrelevant to the model)
const BEFORE: Record<string, string> = { pantry: "35310b8170590281", trailhead: "1e7120927b3378cb", ledger: "6d001c98fe49c665" };
test("designs without x-validate give a model equal to before (pantry/trailhead/ledger)", () => {
  for (const [name, want] of Object.entries(BEFORE)) assert.equal(sha(parseDesign(design(name))), want, name);
});
