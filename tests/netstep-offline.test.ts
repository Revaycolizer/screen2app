import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { FakeClock } from "../packages/resilience/clock.ts";
import { installDeps, newBreaker, type Runner } from "../packages/screen2app/src/net/index.ts";
import { mkTmp } from "./helpers/tmp.ts";

const go = async (dir?: string) => {
  const clock = new FakeClock();
  let calls = 0;
  const runner: Runner = async () => { calls++; return { code: 0, stderr: "" }; };
  const r = await installDeps(dir ?? "/x", runner, { clock, breaker: newBreaker(clock), offline: true });
  return { r, calls };
};

test("--offline skips install: runner never called, result skipped(offline)", async () => {
  const { r, calls } = await go();
  assert.deepEqual(r, { skipped: "offline", attempts: 0 });
  assert.equal(calls, 0);
});

test("offline with node_modules present is still skipped, no error", async () => {
  const dir = mkTmp(join(process.env.TMPDIR ?? "/tmp", "off-"));
  mkdirSync(join(dir, "node_modules"));
  const { r, calls } = await go(dir);
  assert.equal(r.skipped, "offline");
  assert.equal(calls, 0);
});
