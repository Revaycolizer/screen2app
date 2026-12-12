// Part-id guard, nested-quantifier patterns, 413 body cap, unmapped-error alert, schema examples.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { generateToDir, parseDesign } from "../packages/screen2app/src/index.ts";
import { unmapped } from "../packages/screen2app/src/targets/one/runtime/forms/unmapped.ts";
import { gen, item, root, schemasFile, tmp, withRules } from "./helpers/form-fixture.ts";

const made: string[] = [];
after(() => made.forEach((d) => rmSync(d, { recursive: true, force: true })));
const forms = join(root, "packages/screen2app/src/targets/one/runtime/forms");

test("a part id that is __proto__, constructor or prototype cannot carry x-validate", () => {
  for (const id of ["__proto__", "constructor", "prototype"]) {
    const doc = withRules({ required: true });
    item(doc, "amt-field").id = id;
    assert.throws(() => parseDesign(doc), new RegExp(`x-validate on ${id}: the part id "${id}" is reserved`), id);
  }
  assert.ok(parseDesign(withRules({ required: true })), "an ordinary id still parses");
});

test("nested quantifier patterns are a design error, linear ones are not", () => {
  for (const p of ["^(a+)+$", "(a*)*", "^(\\w+\\s?)*$", "^(a{2,})+$"]) {
    assert.throws(() => parseDesign(withRules({ pattern: p })), /x-validate on amt-field: pattern has a nested quantifier/, p);
  }
  for (const p of ["^\\d+(\\.\\d+)?$", "^[a-z]+$", "^([+*])+$", "(a|b)+"]) assert.ok(parseDesign(withRules({ pattern: p })), p);
});

async function endpoint() {
  const out = join(tmp(), "app");
  made.push(dirname(out));
  generateToDir(withRules({ required: true, type: "number" }), out, { target: "one", pageSize: 2, extra: {} });
  const file = join(out, "routes/api/forms/AddAmountScreen+api.ts");
  writeFileSync(file.replace("+api", "-run"), readFileSync(file, "utf8").replace(/import \{ createAPIRoute \} from "one";/, "const createAPIRoute = (f: unknown) => f;"));
  return ((await import(file.replace("+api", "-run"))) as { POST: (r: Request) => Promise<Response> }).POST;
}
const post = (body: BodyInit, headers: Record<string, string> = {}) => new Request("http://x/api", { method: "POST", body, headers, ...(typeof body === "string" ? {} : { duplex: "half" }) } as RequestInit);

test("endpoint refuses a body over 65536 bytes with 413 problem+json, before parsing", async () => {
  const POST = await endpoint();
  const big = JSON.stringify({ "amt-field": "1", pad: "x".repeat(70000) });
  for (const [what, req] of [["content-length", post(big)], ["no length (stream)", post(new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode(big)); c.close(); } }))]] as const) {
    const r = await POST(req);
    assert.equal(r.status, 413, what);
    assert.match(r.headers.get("content-type")!, /application\/problem\+json/, what);
    assert.equal(((await r.json()) as { status: number }).status, 413, what);
  }
  let pulled = 0;   // 5 MB in 16 KB chunks: the endpoint must stop reading at the cap, not buffer it all
  const chunk = new Uint8Array(16384).fill(120);
  const long = new ReadableStream({ pull(c) { pulled++; pulled > 320 ? c.close() : c.enqueue(chunk); } });
  assert.equal((await POST(post(long))).status, 413);
  assert.ok(pulled <= 8, `read ${pulled} chunks (${pulled * 16} KB) before refusing`);
  assert.equal((await POST(post(JSON.stringify({ "amt-field": "12.5" })))).status, 200, "a small valid body still passes");
  assert.equal((await POST(post(JSON.stringify({ "amt-field": "abc" })))).status, 422, "and a small invalid one is 422");
});

test("errors that fit no field are collected, and the form shows them in one focused alert", () => {
  assert.deepEqual(unmapped(["a", "b"], { a: "A", _form: "Dates clash", ghost: "Nope" }), ["Dates clash", "Nope"]);
  assert.deepEqual(unmapped(["a"], { a: "A" }), []);
  const form = readFileSync(join(forms, "ValidatedForm.tsx"), "utf8");
  assert.match(form, /<FormAlert messages=\{loose\.list\} focus=\{loose\.focus\} \/>/);
  assert.match(form, /showLoose\(errors\);\s*\n\s*if \(Object\.keys\(errors\)\.length\)/, "client errors");
  assert.match(form, /valid\.setErrors\(fromServer\), showLoose\(fromServer\)/, "a 422 naming an unknown part");
  const alert = readFileSync(join(forms, "FormAlert.tsx"), "utf8");
  assert.match(alert, /role="alert" tabIndex=\{-1\}/);
  assert.match(alert, /ref\.current\?\.focus\(\)/);
});

test("F2: a schema-ref field with examples gets the builtin case list, the valid sample and the server case", () => {
  const ex = { valid: "12.50", invalid: ["", "abc", "-5", "100000000"] };
  const std = "export default { a: {\"~standard\": {version:1, vendor:\"x\", validate:(v:unknown)=>({value:v})}} };\n";
  const { files } = gen(withRules({ schema: "a", serverSchema: "a", examples: ex }, { "det-note": { schema: "a", examples: { invalid: ["x".repeat(81)] } } }), { validator: "standard-schema", schemas: schemasFile(std) });
  const t = files.get("tests/validation.one.test.ts")! + (files.get("tests/validation.2.one.test.ts") ?? "");
  for (const name of ["empty amount is rejected and the screen stays", "amount abc is rejected", "amount -5 is rejected", "amount 100000000 is rejected", "over-long (81 chars) note is rejected", "server-only rule: 2000000"]) {
    assert.ok(t.includes(name), name);
  }
  assert.ok(t.includes('.fill("12.50")'), "valid sample comes from examples");
  assert.throws(() => parseDesign(withRules({ schema: "a", examples: { invalid: [1] } })), /examples must be/);
});

test("the 29-char ReDoS input is refused when the design is read: it never reaches a regex, because the design cannot carry the pattern (< 50 ms to refuse)", () => {
  const t0 = performance.now();
  assert.throws(() => parseDesign(withRules({ pattern: "^(a+)+$" })), /nested quantifier/);
  assert.ok(performance.now() - t0 < 50);
});
