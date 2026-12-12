import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeClock } from "../packages/resilience/clock.ts";
import { drive } from "./helpers/fakes.ts";
import { installDeps, Interrupted, newBreaker, type Runner } from "../packages/screen2app/src/net/index.ts";

const refused = "npm error code ECONNREFUSED\nnpm error FetchError: connect ECONNREFUSED 127.0.0.1:1";

test("Ctrl-C while sleeping before a retry: no second attempt, Interrupted", async () => {
  const clock = new FakeClock(), ac = new AbortController();
  let calls = 0;
  const runner: Runner = async () => { calls++; return { code: 1, stderr: refused }; };
  const run = installDeps("/x", runner, {
    clock, breaker: newBreaker(clock), random: () => 0, baseDelayMs: 1000, signal: ac.signal,
    onRetry: () => queueMicrotask(() => ac.abort()),   // the sleep is registered, then Ctrl-C arrives
  });
  const e = await drive(clock, run.then(() => null, (x) => x));
  assert.ok(e instanceof Interrupted, String(e));
  assert.equal(calls, 1, "the runner must not start again after the abort");
});

test("an already aborted signal never starts the runner", async () => {
  const clock = new FakeClock(), ac = new AbortController();
  ac.abort();
  let calls = 0;
  const runner: Runner = async () => { calls++; return { code: 0, stderr: "" }; };
  const e = await drive(clock, installDeps("/x", runner, { clock, breaker: newBreaker(clock), signal: ac.signal }).then(() => null, (x) => x));
  assert.ok(e instanceof Interrupted);
  assert.equal(calls, 0);
});
