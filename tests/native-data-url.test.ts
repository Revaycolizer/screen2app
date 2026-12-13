// Native URL mode: the app's net.ts calls a server that runs the +api.ts logic; same client, same behaviour.
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { symlinkSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { generateToDir } from "../packages/screen2app/src/index.ts";
import { createMockBackend } from "../packages/pagination/mockBackend.ts";
import { root } from "./helpers/cli-io.ts";
import { example, NATIVE } from "./helpers/native.ts";
import { mkTmp } from "./helpers/tmp.ts";

const PATH = "/api/lists/g-home-list";
type Page = { items: { seq: string }[]; nextCursor: string | null };
type Net = { client: { getJson<T>(p: string, q?: Record<string, unknown>): Promise<T>; breakerState(): string } };
const seqs = (p: Page) => p.items.map((r) => r.seq);

/** a server running the route's logic over the app's own rows; `hits` counts requests */
async function serve(port = 0) {
  const hits = { n: 0 };
  const server: Server = createServer();
  await new Promise<void>((r) => server.listen(port, "127.0.0.1", r));
  return { server, hits, port: (server.address() as AddressInfo).port };
}

async function app(url: string) {
  const out = join(mkTmp(join(process.env.TMPDIR ?? "/tmp", "nu-")), "app");
  generateToDir(example("pantry"), out, { target: "one", pageSize: 2, extra: { native: { ...NATIVE, dataUrl: url } } });
  symlinkSync(join(root, "node_modules"), join(out, "node_modules"));
  const { rows } = (await import(join(out, "data/g-home-list.ts"))) as { rows: { seq: string }[] };
  const net = (await import(join(out, "net.ts"))) as Net;
  return { net, rows };
}

async function live() {
  const { server, hits, port } = await serve();
  const { net, rows } = await app(`http://127.0.0.1:${port}`);
  const backend = createMockBackend(rows, { key: (r) => r.seq, maxLimit: 50 });
  server.on("request", (req, res) => {
    hits.n++;
    const r = backend.serve(new URL(req.url!, "http://x"));
    res.writeHead(r.status, { "content-type": "application/json" }).end(JSON.stringify(r.body));
  });
  return { server, hits, client: net.client, backend };
}

test("pages over HTTP equal the mock backend's", async () => {
  const { server, client, backend } = await live();
  try {
    let cursor: string | null = null, c: string | null = null, n = 0;
    do { const p: Page = await client.getJson(PATH, { limit: 2, cursor }); assert.deepEqual(p, backend.page(2, c)); c = cursor = p.nextCursor; n++; } while (cursor);
    assert.equal(n, 3);
  } finally { server.close(); }
});

test("fault=t:0:1 gives one 503, then the page", async () => {
  const { server, hits, client } = await live();
  try {
    const p: Page = await client.getJson(PATH, { limit: 2, fault: "u1:0:1" });
    assert.equal(hits.n, 2);
    assert.deepEqual(seqs(p), ["0000", "0001"]);
  } finally { server.close(); }
});

test("fault=t:0:9 gives HttpError 503, the breaker opens, the next call sends no request", async () => {
  const { server, hits, client } = await live();
  try {
    for (let i = 0; i < 3; i++) await assert.rejects(client.getJson(PATH, { limit: 2, fault: "u2:0:9" }), (e: any) => e.name === "HttpError" && e.status === 503);
    assert.equal(client.breakerState(), "open");
    const before = hits.n;
    await assert.rejects(client.getJson(PATH, { limit: 2 }));
    assert.equal(hits.n, before);
  } finally { server.close(); }
});

test("a rejected fetch (nothing listening) is retried, then the breaker opens", async () => {
  const dead = await serve();
  dead.server.close();
  const { net } = await app(`http://127.0.0.1:${dead.port}`);
  for (let i = 0; i < 3; i++) await assert.rejects(net.client.getJson(PATH, { limit: 2 }), (e: any) => e instanceof TypeError && !/invalid/.test(e.message));
  assert.equal(net.client.breakerState(), "open");
  await assert.rejects(net.client.getJson(PATH, { limit: 2 }), (e: any) => e.name === "BreakerOpenError");
});
