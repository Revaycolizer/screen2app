import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeClock } from "../packages/resilience/clock.ts";
import { drive } from "./helpers/fakes.ts";
import { createFetchStep, installDeps, newBreaker, StepError, type Runner } from "../packages/screen2app/src/net/index.ts";

const down = "npm error code ECONNRESET\nnpm error read ECONNRESET";
const notFound = "npm error code E404\nnpm error 404 Not Found";
const rig = (reply: () => { code: number; stderr: string }) => {
  const clock = new FakeClock();
  const calls: number[] = [];
  const runner: Runner = async () => { calls.push(clock.now()); return reply(); };
  return { clock, calls, runner, o: { clock, breaker: newBreaker(clock), attempts: 2, baseDelayMs: 100, maxDelayMs: 100, random: () => 0 } };
};
const err = async (clock: FakeClock, p: Promise<unknown>) => drive(clock, p.then(() => null, (e) => e as StepError));

test("3 exhausted steps open the breaker; the 4th fails fast with exit 5 and does not call the runner", async () => {
  const { clock, calls, runner, o } = rig(() => ({ code: 1, stderr: down }));
  for (let i = 0; i < 3; i++) assert.equal((await err(clock, installDeps("/x", runner, o)))!.exit, 4);
  const before = calls.length;
  const e = (await err(clock, installDeps("/x", runner, o)))!;
  assert.equal(e.exit, 5);
  assert.equal(calls.length, before);
  assert.match(e.message, /too many recent failures/);
});

test("breaker half-opens after resetTimeout and a success closes it", async () => {
  let up = false;
  const { clock, calls, runner, o } = rig(() => (up ? { code: 0, stderr: "" } : { code: 1, stderr: down }));
  for (let i = 0; i < 3; i++) await err(clock, installDeps("/x", runner, o));
  assert.equal(o.breaker.state(), "open");
  up = true;
  clock.advance(30_000);
  assert.equal(o.breaker.state(), "half-open");
  await drive(clock, installDeps("/x", runner, o));
  assert.equal(o.breaker.state(), "closed");
  assert.ok(calls.length > 6);
});

test("a permanent failure is not counted by the breaker (only exhausted transient steps are)", async () => {
  const { clock, runner, o } = rig(() => ({ code: 1, stderr: notFound }));
  for (let i = 0; i < 5; i++) assert.equal((await err(clock, installDeps("/x", runner, o)))!.exit, 3);
  assert.equal(o.breaker.state(), "closed");
});

test("limiter spaces three fetchStep calls (fake clock)", async () => {
  const clock = new FakeClock();
  const at: number[] = [];
  const fetch = async () => { at.push(clock.now()); return new Response("ok"); };
  const get = createFetchStep({ clock, breaker: newBreaker(clock), fetch, burst: 1, perSecond: 1 });
  await drive(clock, Promise.all([get("http://a/1"), get("http://a/2"), get("http://a/3")]));
  assert.deepEqual(at.map((t) => Math.round(t / 100) / 10), [0, 1, 2]);
});

test("fetchStep: 503 then 200 retries; 404 fails fast with exit 3; Retry-After is honoured", async () => {
  const clock = new FakeClock();
  const replies = [new Response("", { status: 503, headers: { "retry-after": "7" } }), new Response("ok")];
  const get = createFetchStep({ clock, breaker: newBreaker(clock), fetch: async () => replies.shift()!, random: () => 0, baseDelayMs: 100 });
  const res = await drive(clock, get("http://a/x"));
  assert.equal(res.status, 200);
  assert.ok(clock.sleeps.includes(7000), String(clock.sleeps));
  const nf = createFetchStep({ clock, breaker: newBreaker(clock), fetch: async () => new Response("", { status: 404 }) });
  assert.equal(((await err(clock, nf("http://a/y"))) as StepError).exit, 3);
});
