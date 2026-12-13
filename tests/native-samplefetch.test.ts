import assert from "node:assert/strict";
import { test } from "node:test";
import { createSampleFetch } from "../packages/screen2app/src/targets/one/runtime/native/lib/sampleFetch.ts";

const seen: string[] = [];
const route = { serve: (u: { searchParams: { get(k: string): string | null } }) => { seen.push(String(u.searchParams.get("q"))); return { status: 200, body: { ok: true } }; } };
const space = { serve: () => ({ status: 200, body: { hit: "space" } }) };
const get = createSampleFetch({ "/api/a b": space, "/api/a+b": route, "/api/a": route });

test("a malformed escape answers 400 instead of throwing", async () => {
  for (const u of ["/api/%E0%A4%A", "/api/a?q=%zz", "/api/a?%=1"]) {
    const r = await get(u);
    assert.equal(r.status, 400, u);
    assert.deepEqual(await r.json(), { error: "bad request" });
  }
});

test("the path keeps + as it is; the query still reads + as a space", async () => {
  assert.equal((await get("/api/a+b?q=x+y")).status, 200);
  assert.equal(seen.at(-1), "x y");
  assert.equal((await get("/api/a?q=%41")).status, 200);
  assert.equal(seen.at(-1), "A");
  assert.deepEqual(await (await get("/api/a%20b")).json(), { hit: "space" });
  assert.deepEqual(await (await get("/api/a+b")).json(), { ok: true });
});

test("the request init reaches a route, and a route may answer with a promise", async () => {
  let got = "";
  const post = createSampleFetch({ "/api/p": { serve: async (_u, init) => { got = String(init?.body); return { status: 201, body: { ok: true } }; } } });
  const r = await post("/api/p", { method: "POST", body: "hello" });
  assert.equal(r.status, 201);
  assert.equal(got, "hello");
});
