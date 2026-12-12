import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeClock } from "../packages/resilience/clock.ts";
import { drive } from "./helpers/fakes.ts";
import { installDeps, newBreaker, StepError, type Runner } from "../packages/screen2app/src/net/index.ts";

const refused = "npm error code ECONNREFUSED\nnpm error FetchError: connect ECONNREFUSED 127.0.0.1:1";
const notFound = "npm error code E404\nnpm error 404 Not Found - GET https://registry.npmjs.org/nope - Not found";
const script = (replies: { code: number; stderr: string }[]) => {
  const calls: string[][] = [];
  const runner: Runner = async (cmd) => { calls.push(cmd); return replies.length > 1 ? replies.shift()! : replies[0]; };
  return { calls, runner };
};
const ok = { code: 0, stderr: "" };
const setup = () => { const clock = new FakeClock(); return { clock, o: { clock, breaker: newBreaker(clock), random: () => 0.5, baseDelayMs: 1000, maxDelayMs: 30_000 } }; };
const fails = async (clock: FakeClock, p: Promise<unknown>) => { const e = await drive(clock, p.then(() => null, (x) => x)); assert.ok(e instanceof StepError, String(e)); return e; };

test("transient failure then success: one retry with attempt 2 and delay in [base/2, base]", async () => {
  const { clock, o } = setup();
  const { calls, runner } = script([{ code: 1, stderr: refused }, ok]);
  const seen: unknown[] = [];
  const r = await drive(clock, installDeps("/x", runner, { ...o, random: () => 0, onRetry: (x) => seen.push(x) }));
  assert.equal(r.attempts, 2);
  assert.equal(calls.length, 2);
  assert.equal(seen.length, 1);
  const s = seen[0] as { attempt: number; of: number; delayMs: number; cause: string };
  assert.deepEqual([s.attempt, s.of, s.delayMs], [2, 5, 500]);   // random 0 = lower bound base/2
  assert.match(s.cause, /^ECONNREFUSED: /);
});

test("permanent fails fast: 1 call, exit 3, cause names E404", async () => {
  const { clock, o } = setup();
  const { calls, runner } = script([{ code: 1, stderr: notFound }]);
  const e = await fails(clock, installDeps("/x", runner, o));
  assert.equal(calls.length, 1);
  assert.equal(e.exit, 3);
  assert.equal(e.code, "E404");
  assert.match(e.message, /npm install failed: E404: 404 Not Found/);
  assert.ok(!clock.sleeps.includes(1000), "no backoff sleep happened");
});

test("attempts exhausted: attempts calls, then exit 4 and 'gave up after 5 attempts'", async () => {
  const { clock, o } = setup();
  const { calls, runner } = script([{ code: 1, stderr: refused }]);
  const e = await fails(clock, installDeps("/x", runner, o));
  assert.equal(calls.length, 5);
  assert.equal(e.exit, 4);
  assert.match(e.message, /gave up after 5 attempts: ECONNREFUSED/);
  assert.match(e.hint, /--offline/);
});

test("backoff doubles and is capped at maxDelayMs", async () => {
  const { clock, o } = setup();
  const { runner } = script([{ code: 1, stderr: refused }]);
  const delays: number[] = [];
  await fails(clock, installDeps("/x", runner, { ...o, attempts: 6, baseDelayMs: 1000, maxDelayMs: 3000, random: () => 1, onRetry: (x) => delays.push(x.delayMs) }));
  assert.deepEqual(delays, [1000, 2000, 3000, 3000, 3000]);
});

test("a hung runner is aborted by the per-step timeout and counts as transient", async () => {
  const { clock, o } = setup();
  let aborted = 0;
  const runner: Runner = (_c, x) => new Promise(() => x.signal.addEventListener("abort", () => aborted++));
  const e = await fails(clock, installDeps("/x", runner, { ...o, attempts: 2, timeoutMs: 5000 }));
  assert.equal(aborted, 2);
  assert.match(e.message, /gave up after 2 attempts: timed out after 5s/);
});
