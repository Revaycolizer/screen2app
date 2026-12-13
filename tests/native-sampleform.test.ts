// The in-app form route: stores once per key, answers 400 / 413 / 422 problems like the server route.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createFormRoute } from "../packages/screen2app/src/targets/one/runtime/native/lib/sampleForm.ts";

function store() {
  const saved = new Map<string, { id: number }>();
  let last = 0;
  return { get: (k: string) => saved.get(k), put: (k: string, _v: unknown) => { const e = { id: ++last }; saved.set(k, e); return e; } };
}
const url = { searchParams: { get: () => null } };
const post = (r: ReturnType<typeof createFormRoute>, body: string, key = "k") => r.serve(url, { method: "POST", body, headers: { "idempotency-key": key } });

test("the same key twice stores once; a new key gets the next id", async () => {
  const r = createFormRoute({ replay: store() });
  const a = await post(r, '{"a":1}', "k1");
  const b = await post(r, '{"a":1}', "k1");
  const c = await post(r, '{"a":1}', "k2");
  assert.deepEqual(a.body, { ok: true, id: 1, replay: false });
  assert.deepEqual(b.body, { ok: true, id: 1, replay: true });
  assert.equal((c.body as { id: number }).id, 2);
});

test("a body that is not an object answers 400 and an oversized one 413", async () => {
  const r = createFormRoute({ replay: store() });
  assert.equal((await post(r, "[1]")).status, 400);
  assert.equal((await post(r, "x".repeat(65537))).status, 413);
});

test("a failed check answers 422 as a problem with the field errors", async () => {
  const errors = { amt: "too big" };
  const r = createFormRoute({ replay: store(), check: async () => ({ body: { status: 422, errors } }) });
  const out = await post(r, '{"amt":"9"}');
  assert.equal(out.status, 422);
  assert.equal(out.headers?.["content-type"], "application/problem+json");
  assert.deepEqual((out.body as { errors: unknown }).errors, errors);
});

test("a header set as Headers is read for the key", async () => {
  const r = createFormRoute({ replay: store() });
  const init = { method: "POST", body: "{}", headers: new Headers({ "Idempotency-Key": "h" }) };
  await r.serve(url, init);
  assert.equal(((await r.serve(url, init)).body as { replay: boolean }).replay, true);
});

const cap = /const MAX_KEY = (\d+);/.exec(readFileSync(new URL("../packages/screen2app/src/targets/one/formcap.ts", import.meta.url), "utf8"))![1];
const source = readFileSync(new URL("../packages/screen2app/src/targets/one/runtime/native/lib/sampleForm.ts", import.meta.url), "utf8");

test("a key over the server cap answers 400 before the body is read; the cap itself is accepted", async () => {
  const max = Number(cap);
  const r = createFormRoute({ replay: store() });
  const over = await post(r, "[1]", "k".repeat(max + 1));
  assert.equal(over.status, 400);
  assert.equal(over.headers?.["content-type"], "application/problem+json");
  assert.deepEqual(over.body, { type: "about:blank", title: "Bad request", status: 400, detail: `Idempotency-Key is over ${max} characters` });
  assert.equal((await post(r, "{}", "k".repeat(max))).status, 200);
  assert.equal((await r.serve(url, { method: "POST", body: "{}", headers: new Headers({ "Idempotency-Key": "k".repeat(max + 1) }) })).status, 400);
});

test("the in-app key cap is the server's value, read from the server helper's text", () => {
  assert.match(source, new RegExp(`const MAX_KEY = ${cap};`));
});
