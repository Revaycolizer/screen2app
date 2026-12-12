// The problem tap: keeps 422 field errors keyed by Idempotency-Key (HttpError drops the body).
import { test } from "node:test";
import assert from "node:assert/strict";
import { PROBLEM_TYPE, createProblemTap, problemBody } from "../packages/validation/index.ts";

const reply = (status: number, body: unknown, type = PROBLEM_TYPE) => async () => new Response(JSON.stringify(body), { status, headers: { "content-type": type } });
const post = (tap: ReturnType<typeof createProblemTap>, key: string) => tap.fetch("/x", { method: "POST", headers: { "Idempotency-Key": key } });

test("tap stores the errors of a 422 keyed by Idempotency-Key and take() clears it", async () => {
  const tap = createProblemTap(reply(422, problemBody({ a: "bad" })));
  const res = await post(tap, "k1");
  assert.equal(res.status, 422);
  assert.deepEqual(await res.json(), problemBody({ a: "bad" }), "the response body is still readable");
  assert.deepEqual(tap.take("k1"), { a: "bad" });
  assert.equal(tap.take("k1"), null);
  assert.equal(tap.take("other"), null);
});

test("200 and 500 responses are not stored; a plain-json 422 is not stored", async () => {
  for (const r of [reply(200, { ok: true }), reply(500, problemBody({ a: "x" })), reply(422, problemBody({ a: "x" }), "application/json")]) {
    const tap = createProblemTap(r);
    await post(tap, "k");
    assert.equal(tap.take("k"), null);
  }
});

test("store is bounded", async () => {
  const tap = createProblemTap(reply(422, problemBody({ a: "x" })));
  for (let i = 0; i < 25; i++) await post(tap, `k${i}`);
  assert.equal(tap.take("k0"), null, "oldest evicted");
  assert.equal(tap.take("k4"), null);
  assert.deepEqual(tap.take("k5"), { a: "x" });
  assert.deepEqual(tap.take("k24"), { a: "x" });
});
