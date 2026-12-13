// Native sample mode: the app's own net.ts + native/sample.ts serve the rows through the real client.
import assert from "node:assert/strict";
import { readFileSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { generateToDir } from "../packages/screen2app/src/index.ts";
import { root } from "./helpers/cli-io.ts";
import { example, NATIVE } from "./helpers/native.ts";
import { mkTmp } from "./helpers/tmp.ts";

const out = join(mkTmp(join(process.env.TMPDIR ?? "/tmp", "nd-")), "app");
generateToDir(example("pantry"), out, { target: "one", pageSize: 2, extra: { native: NATIVE } });
symlinkSync(join(root, "node_modules"), join(out, "node_modules"));
const PATH = "/api/lists/g-home-list";
const load = <T>(f: string) => import(join(out, f)) as Promise<T>;
type Page = { items: { seq: string }[]; nextCursor: string | null };
type Net = { client: { getJson<T>(p: string, q?: Record<string, unknown>): Promise<T>; breakerState(): string } };
const seqs = (p: Page) => p.items.map((r) => r.seq);

test("pages through client.getJson equal the mock backend's", async () => {
  const { client } = await load<Net>("net.ts");
  const { createMockBackend } = await load<any>("pagination/mockBackend.ts");
  const { rows } = await load<any>("data/g-home-list.ts");
  const ref = createMockBackend(rows, { key: (r: { seq: string }) => r.seq, maxLimit: 50 });
  let cursor: string | null = null;
  const got: Page[] = [];
  do { const p: Page = await client.getJson(PATH, { limit: 2, cursor }); got.push(p); cursor = p.nextCursor; } while (cursor);
  assert.equal(got.length, 3);
  assert.equal(got[2].nextCursor, null);
  assert.deepEqual(got.flatMap(seqs), ["0000", "0001", "0002", "0003", "0004"]);
  let c: string | null = null;
  for (const p of got) { assert.deepEqual(p, ref.page(2, c)); c = p.nextCursor; }
});

test("createPager ends with 5 items and hasMore false", async () => {
  const { client } = await load<Net>("net.ts");
  const { createPager } = await load<any>("pagination/pager.ts");
  const { httpFetchPage } = await load<any>("pagination/http.ts");
  const pager = createPager({ fetchPage: httpFetchPage(client.getJson, PATH), limit: 2, key: (r: { seq: string }) => r.seq });
  for (let i = 0; i < 3; i++) await pager.loadMore();
  assert.equal(pager.getState().items.length, 5);
  assert.equal(pager.getState().hasMore, false);
});

test("fault=t:0:1 gives one 503, the retry gets the page", async () => {
  const { client } = await load<Net>("net.ts");
  const { routes } = await load<any>("native/sample.ts");
  const seen: number[] = [];
  const serve = routes[PATH].serve.bind(routes[PATH]);
  routes[PATH].serve = (u: URL) => { const r = serve(u); seen.push(r.status); return r; };
  const p: Page = await client.getJson(PATH, { limit: 2, fault: "t1:0:1" });
  assert.deepEqual(seen, [503, 200]);
  assert.deepEqual(seqs(p), ["0000", "0001"]);
  routes[PATH].serve = serve;
});

test("fault=t:0:9 gives HttpError 503, the breaker opens and the next call never reaches fetch", async () => {
  const { client } = await load<Net>("net.ts");
  const { routes } = await load<any>("native/sample.ts");
  let calls = 0;
  const serve = routes[PATH].serve.bind(routes[PATH]);
  routes[PATH].serve = (u: URL) => { calls++; return serve(u); };
  for (let i = 0; i < 3; i++) await assert.rejects(client.getJson(PATH, { limit: 2, fault: "t2:0:9" }), (e: any) => e.name === "HttpError" && e.status === 503);
  assert.equal(client.breakerState(), "open");
  const before = calls;
  await assert.rejects(client.getJson(PATH, { limit: 2 }));
  assert.equal(calls, before);
  routes[PATH].serve = serve;
});

test("BACKEND_OPTS is shared by +api.ts and native/sample.ts; undefined fetch and baseUrl mean unset (the web branch)", async () => {
  const opts = "{ key: (r) => r.seq, maxLimit: 50 }";
  for (const f of ["routes/api/lists/g-home-list+api.ts", "native/sample.ts"]) assert.ok(readFileSync(join(out, f), "utf8").includes(opts), f);
  const { createClient } = await load<any>("resilience/client.ts");
  const real = globalThis.fetch, urls: string[] = [];
  globalThis.fetch = (async (u: string) => { urls.push(u); return new Response("{}"); }) as typeof fetch;
  try { await createClient({ fetch: undefined, baseUrl: undefined }).getJson("/x"); } finally { globalThis.fetch = real; }
  assert.deepEqual(urls, ["/x"]);
});
