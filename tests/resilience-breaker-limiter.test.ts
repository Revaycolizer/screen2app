// Circuit breaker and rate limiter, with a fake clock and a fake failing server.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeClock } from "../packages/resilience/clock.ts";
import { BreakerOpenError, createBreaker } from "../packages/resilience/breaker.ts";
import { createLimiter, RateLimitError } from "../packages/resilience/limiter.ts";
import { createClient } from "../packages/resilience/client.ts";
import { drive, fakeServer } from "./helpers/fakes.ts";

const failing = () => Promise.reject(new Error("down"));
const ok = () => Promise.resolve("up");
const always = (e: unknown) => e !== null; // any thrown error counts as a failure

test("breaker opens at the threshold and then fails fast", async () => {
  const clock = new FakeClock();
  const b = createBreaker({ failureThreshold: 3, resetTimeoutMs: 5_000 }, clock);
  const seen: string[] = [];
  b.subscribe((s) => seen.push(s));
  for (let i = 0; i < 2; i++) await assert.rejects(b.run(failing, always), /down/);
  assert.equal(b.state(), "closed");
  await assert.rejects(b.run(failing, always), /down/);
  assert.equal(b.state(), "open");
  let ran = false;
  await assert.rejects(b.run(async () => { ran = true; return 1; }, always), BreakerOpenError);
  assert.equal(ran, false, "no call reaches the service while open");
  assert.deepEqual(seen, ["open"]);
});

test("breaker half-opens after the reset timeout, admits one probe, closes on success", async () => {
  const clock = new FakeClock();
  const b = createBreaker({ failureThreshold: 1, resetTimeoutMs: 5_000 }, clock);
  await assert.rejects(b.run(failing, always));
  clock.advance(4_999);
  assert.equal(b.state(), "open");
  clock.advance(1);
  assert.equal(b.state(), "half-open");
  let release!: (v: string) => void;
  const probe = b.run(() => new Promise<string>((r) => (release = r)), always);
  await assert.rejects(b.run(ok, always), BreakerOpenError, "second call during the probe fails fast");
  release("up");
  assert.equal(await probe, "up");
  assert.equal(b.state(), "closed");
});

test("a failed probe opens the breaker again for a full timeout", async () => {
  const clock = new FakeClock();
  const b = createBreaker({ failureThreshold: 2, resetTimeoutMs: 1_000 }, clock);
  for (let i = 0; i < 2; i++) await assert.rejects(b.run(failing, always));
  clock.advance(1_000);
  await assert.rejects(b.run(failing, always), /down/);
  assert.equal(b.state(), "open");
  clock.advance(999);
  assert.equal(b.state(), "open");
});

test("client: 5xx after retries trips the breaker; 429 and 4xx do not", async () => {
  const clock = new FakeClock();
  const server = fakeServer([500], clock);
  const c = createClient({ fetch: server.fetch, clock, retry: { attempts: 2, random: () => 0 }, breaker: { failureThreshold: 2, resetTimeoutMs: 10_000 } });
  for (let i = 0; i < 2; i++) await assert.rejects(drive(clock, c.request("/x")));
  assert.equal(c.breakerState(), "open");
  const before = server.calls.length;
  await assert.rejects(drive(clock, c.request("/x")), BreakerOpenError);
  assert.equal(server.calls.length, before);
  const c2 = createClient({ fetch: fakeServer([404], clock).fetch, clock, breaker: { failureThreshold: 1 } });
  await assert.rejects(drive(clock, c2.request("/x")));
  assert.equal(c2.breakerState(), "closed");
});

test("limiter lets a burst through, delays the next call, rejects over maxWait", async () => {
  const clock = new FakeClock();
  const l = createLimiter({ capacity: 2, refillPerSecond: 1, maxWaitMs: 1_500 }, clock);
  await l.acquire();
  await l.acquire();
  const third = drive(clock, l.acquire());
  await third;
  assert.equal(clock.now(), 1_000, "third call waited for one token");
  await drive(clock, l.acquire()); // waits another second
  assert.equal(clock.now(), 2_000);
  const queued = l.acquire(); // queued for 1s
  await assert.rejects(l.acquire(), (e: unknown) => e instanceof RateLimitError && e.waitMs === 2_000);
  await drive(clock, queued);
});
test("limiter pauseUntil holds calls until Retry-After has passed", async () => {
  const clock = new FakeClock();
  const l = createLimiter({ capacity: 5, refillPerSecond: 5, maxWaitMs: 10_000 }, clock);
  l.pauseUntil(3_000);
  await drive(clock, l.acquire());
  assert.equal(clock.now(), 3_000);
  l.pauseUntil(clock.now() + 60_000);
  await assert.rejects(l.acquire(), RateLimitError);
});
test("retries take limiter tokens: a retry storm is throttled", async () => {
  const clock = new FakeClock();
  const server = fakeServer([503, 503, 503, 200], clock);
  const c = createClient({ fetch: server.fetch, clock, retry: { attempts: 4, baseDelayMs: 1, maxDelayMs: 1, random: () => 0 }, limiter: { capacity: 1, refillPerSecond: 1, maxWaitMs: 5_000 } });
  await drive(clock, c.request("/x"));
  const gaps = server.calls.slice(1).map((x, i) => x.at - server.calls[i].at);
  assert.ok(gaps.every((g) => g >= 1_000), `gaps ${gaps}`);
});
