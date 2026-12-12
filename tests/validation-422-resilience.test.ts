// Real server + real fetch through packages/resilience: a 422 is never retried and never trips the breaker.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { createClient, HttpError } from "../packages/resilience/client.ts";
import { createProblemTap } from "../packages/validation/index.ts";
import { invalid, startProblemServer } from "./helpers/problem-server.ts";

const fast = { retry: { attempts: 4, baseDelayMs: 1, maxDelayMs: 2 }, breaker: { failureThreshold: 3, resetTimeoutMs: 60_000 } };
const servers: { close: () => Promise<void> }[] = [];
after(() => Promise.all(servers.map((s) => s.close())));
async function setup(routes: Parameters<typeof startProblemServer>[0]) {
  const server = await startProblemServer(routes);
  servers.push(server);
  const tap = createProblemTap();
  const client = createClient({ baseUrl: server.url, fetch: tap.fetch, ...fast });
  return { server, tap, client };
}
const post = (c: ReturnType<typeof createClient>, path: string) => c.postJson(path, { amt: "-5" }).catch((e: unknown) => e);

test("422 is not retried (server saw exactly 1 request)", async () => {
  const { server, client } = await setup({ "/f": [invalid({ amt: "bad" })] });
  const e = await post(client, "/f");
  assert.ok(e instanceof HttpError && e.status === 422);
  assert.equal(server.count("/f"), 1);
});

test("5 consecutive 422s do not open the breaker (state stays closed, threshold 3)", async () => {
  const { server, client } = await setup({ "/f": [invalid({ amt: "bad" })] });
  for (let i = 0; i < 5; i++) assert.equal(((await post(client, "/f")) as HttpError).status, 422);
  assert.equal(client.breakerState(), "closed");
  assert.equal(server.count("/f"), 5, "every call reached the server: none short-circuited");
});

test("422 then 200 on the same client works", async () => {
  const { client } = await setup({ "/f": [invalid({ amt: "bad" }), { status: 200, body: { saved: true } }] });
  assert.equal(((await post(client, "/f")) as HttpError).status, 422);
  assert.deepEqual(await client.postJson("/f", { amt: "5" }), { saved: true });
});

test("503 is still retried and counted (control)", async () => {
  const { server, client } = await setup({ "/down": [{ status: 503 }] });
  assert.equal(((await post(client, "/down")) as HttpError).status, 503);
  assert.equal(server.count("/down"), 4, "retried up to attempts");
  for (let i = 0; i < 2; i++) await post(client, "/down");
  assert.equal(client.breakerState(), "open", "3 exhausted 503 calls open the breaker");
});

test("HttpError(422).status and tap.take(key) give field errors", async () => {
  const { server, tap, client } = await setup({ "/f": [invalid({ amt: "Must be at least 1", note: "Too long" })] });
  const e = await post(client, "/f");
  assert.equal((e as HttpError).status, 422);
  const key = server.seen[0].headers["idempotency-key"] as string;
  assert.ok(key);
  assert.deepEqual(tap.take(key), { amt: "Must be at least 1", note: "Too long" });
});

test("Idempotency-Key header is the same on every attempt of one request", async () => {
  const { server, client } = await setup({ "/r": [{ status: 503 }, { status: 503 }, { status: 200 }] });
  await client.postJson("/r", {});
  const keys = server.seen.map((s) => s.headers["idempotency-key"]);
  assert.equal(keys.length, 3);
  assert.ok(keys[0] && keys.every((k) => k === keys[0]));
});
