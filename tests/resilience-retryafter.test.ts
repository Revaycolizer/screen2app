// A hostile or broken Retry-After must not lock the client out (fake clock).
import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeClock } from "../packages/resilience/clock.ts";
import { retryAfterMs, HttpError, RateLimitError } from "../packages/resilience/errors.ts";
import { createClient } from "../packages/resilience/client.ts";
import { drive, fakeServer } from "./helpers/fakes.ts";

const T0 = Date.parse("2026-12-12T10:00:00Z");
const retry = { attempts: 1, maxRetryAfterMs: 30_000, random: () => 1 };
const mk = (script: Parameters<typeof fakeServer>[0], clock: FakeClock) => {
  const server = fakeServer(script, clock);
  return { server, c: createClient({ fetch: server.fetch, clock, retry, breaker: { failureThreshold: 99 } }) };
};

test("probe: 429 retry-after 86400 then a second call: second call reaches the server", async () => {
  const clock = new FakeClock(T0);
  const { c, server } = mk([{ status: 429, headers: { "retry-after": "86400" } }, 200], clock);
  await assert.rejects(drive(clock, c.request("/x")), (e: unknown) => e instanceof HttpError && e.status === 429);
  const res = await drive(clock, c.request("/x"));
  assert.equal(res.status, 200);
  assert.equal(server.calls.length, 2, "second call was not blocked by the limiter");
});

test("a believable but long Retry-After pauses only up to the clamp, then the client recovers", async () => {
  const clock = new FakeClock(T0);
  const { c, server } = mk([{ status: 429, headers: { "retry-after": "3000" } }, 200], clock);
  await assert.rejects(drive(clock, c.request("/x")), HttpError);
  await assert.rejects(drive(clock, c.request("/x")), RateLimitError, "paused while the clamp runs");
  assert.equal(server.calls.length, 1);
  clock.advance(30_000); // the clamp (30 s), not 3000 s
  assert.equal((await drive(clock, c.request("/x"))).status, 200);
});

test("the clamp is configurable", async () => {
  const clock = new FakeClock(T0);
  const server = fakeServer([{ status: 429, headers: { "retry-after": "50" } }, 200], clock);
  const c = createClient({ fetch: server.fetch, clock, retry: { ...retry, maxRetryAfterMs: 5_000 }, breaker: { failureThreshold: 99 } });
  await assert.rejects(drive(clock, c.request("/x")), HttpError);
  clock.advance(5_000);
  assert.equal((await drive(clock, c.request("/x"))).status, 200);
});

test("garbage, negative and absurd Retry-After values are ignored", () => {
  for (const v of ["99999999999", "-5", "1e3", "0x10", "  ", "", "abc", "1.5", "3601", "Fri, 01 Jan 2099 00:00:00 GMT", "2099-01-01", "Fri, 99 Zzz 2026 00:00:00 GMT"]) {
    assert.equal(retryAfterMs(v, T0), undefined, JSON.stringify(v));
  }
  assert.equal(retryAfterMs(null, T0), undefined);
});

test("valid Retry-After values still parse (seconds, ceiling, HTTP date, past date)", () => {
  assert.equal(retryAfterMs("7", T0), 7000);
  assert.equal(retryAfterMs("0", T0), 0);
  assert.equal(retryAfterMs("3600", T0), 3_600_000);
  assert.equal(retryAfterMs("Sat, 12 Dec 2026 10:00:30 GMT", T0), 30_000);
  assert.equal(retryAfterMs("Sat, 12 Dec 2026 09:00:00 GMT", T0), 0);
});
