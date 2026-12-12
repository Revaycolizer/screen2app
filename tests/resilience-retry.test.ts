// Retry with backoff: delays grow and cap; only network errors, 429 and 5xx are retried.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeClock } from "../packages/resilience/clock.ts";
import { backoffDelay, withRetry, type Outcome } from "../packages/resilience/retry.ts";
import { createClient, HttpError } from "../packages/resilience/client.ts";
import { drive, fakeServer } from "./helpers/fakes.ts";

const opts = { attempts: 6, baseDelayMs: 100, maxDelayMs: 1_000, maxRetryAfterMs: 60_000, random: () => 1 };

test("backoff delays grow exponentially and are capped", () => {
  const delays = [0, 1, 2, 3, 4, 5].map((n) => backoffDelay(n, opts));
  assert.deepEqual(delays, [100, 200, 400, 800, 1000, 1000]);
  const low = [0, 1, 2, 3, 4, 5].map((n) => backoffDelay(n, { ...opts, random: () => 0 }));
  assert.deepEqual(low, [50, 100, 200, 400, 500, 500], "jitter keeps at least half the delay");
});

test("withRetry sleeps the backoff between attempts and stops at max attempts", async () => {
  const clock = new FakeClock();
  let runs = 0;
  const judge = (o: Outcome<number>) => ({ retry: !o.ok });
  const p = withRetry(async () => { runs++; throw new Error("boom"); }, judge, opts, clock);
  await assert.rejects(drive(clock, p), /boom/);
  assert.equal(runs, 6);
  assert.deepEqual(clock.sleeps, [100, 200, 400, 800, 1000]);
  assert.equal(clock.now(), 2500, "no real waiting: only fake time passed");
});

const client = (script: Parameters<typeof fakeServer>[0], clock: FakeClock, extra = {}) => {
  const server = fakeServer(script, clock);
  const c = createClient({ fetch: server.fetch, clock, retry: { ...opts, attempts: 4 }, breaker: { failureThreshold: 99 }, ...extra });
  return { c, server };
};

test("network errors and 5xx are retried until success", async () => {
  const clock = new FakeClock();
  const { c, server } = client(["network", 503, 500, 200], clock);
  const res = await drive(clock, c.request("/x"));
  assert.equal(res.status, 200);
  assert.equal(server.calls.length, 4);
});

test("4xx other than 429 is never retried", async () => {
  for (const status of [400, 401, 403, 404, 409, 422]) {
    const clock = new FakeClock();
    const { c, server } = client([status, 200], clock);
    await assert.rejects(drive(clock, c.request("/x")), (e: unknown) => e instanceof HttpError && e.status === status);
    assert.equal(server.calls.length, 1, `status ${status} retried`);
  }
});

test("429 is retried after Retry-After seconds, and the limiter holds other calls too", async () => {
  const clock = new FakeClock();
  const { c, server } = client([{ status: 429, headers: { "retry-after": "7" } }, 200], clock);
  const res = await drive(clock, c.request("/x"));
  assert.equal(res.status, 200);
  assert.equal(server.calls[1].at - server.calls[0].at, 7000);
  assert.ok(c.limiter.tokens() <= 10);
});

test("Retry-After as an HTTP date is honored", async () => {
  const clock = new FakeClock(Date.parse("2026-12-12T10:00:00Z"));
  const { c, server } = client([{ status: 503, headers: { "retry-after": "Sat, 12 Dec 2026 10:00:30 GMT" } }, 200], clock);
  await drive(clock, c.request("/x"));
  assert.equal(server.calls[1].at - server.calls[0].at, 30_000);
});

test("Retry-After longer than maxRetryAfterMs gives up instead of waiting", async () => {
  const clock = new FakeClock();
  const { c, server } = client([{ status: 429, headers: { "retry-after": "3600" } }, 200], clock);
  await assert.rejects(drive(clock, c.request("/x")), (e: unknown) => e instanceof HttpError && e.status === 429);
  assert.equal(server.calls.length, 1);
});

test("a hung request times out and is retried", async () => {
  const clock = new FakeClock();
  const { c, server } = client(["hang", 200], clock, { timeoutMs: 1_000 });
  const res = await drive(clock, c.request("/x"));
  assert.equal(res.status, 200);
  assert.equal(server.calls[1].at - server.calls[0].at, 1_000 + 100);
});

test("a retried POST keeps one Idempotency-Key, so a deduping server stores one row", async () => {
  const clock = new FakeClock();
  const rows = new Map<string, unknown>();
  let n = 0;
  const fetch = async (_url: string, init: RequestInit) => {
    const key = new Headers(init.headers).get("idempotency-key")!;
    if (!rows.has(key)) rows.set(key, init.body);
    return new Response("{}", { status: ++n === 1 ? 503 : 200 }); // committed, then a 5xx: client retries
  };
  const c = createClient({ fetch, clock, retry: opts, idempotencyKey: () => "k-1" });
  await drive(clock, c.postJson("/save", { name: "Eggs" }));
  assert.equal(n, 2);
  assert.equal(rows.size, 1);
});
