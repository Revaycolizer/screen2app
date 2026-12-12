import { test } from "node:test";
import assert from "node:assert/strict";
import { FakeClock } from "../packages/resilience/clock.ts";
import { installDeps, newBreaker, NPM_ARGS, type Runner } from "../packages/screen2app/src/net/index.ts";

const run = async (extra: object = {}) => {
  const clock = new FakeClock();
  const seen: { cmd: string[]; cwd: string; timeoutMs: number }[] = [];
  const runner: Runner = async (cmd, o) => { seen.push({ cmd, cwd: o.cwd, timeoutMs: o.timeoutMs }); return { code: 0, stderr: "" }; };
  const r = await installDeps("/work/app", runner, { clock, breaker: newBreaker(clock), ...extra });
  return { seen, r };
};

test("installDeps passes the exact argv and cwd, with the default 120 s timeout", async () => {
  const { seen, r } = await run();
  assert.deepEqual(seen, [{ cmd: ["npm", "install", "--ignore-scripts", "--no-audit", "--no-fund", "--fetch-retries=0"], cwd: "/work/app", timeoutMs: 120_000 }]);
  assert.equal(r.attempts, 1);
});

test("--ignore-scripts and --fetch-retries=0 are always present; npm binary and timeout can be set", async () => {
  assert.ok(NPM_ARGS.includes("--ignore-scripts") && NPM_ARGS.includes("--fetch-retries=0"));
  const { seen } = await run({ npm: "/opt/npm", timeoutMs: 5000 });
  assert.equal(seen[0].cmd[0], "/opt/npm");
  assert.equal(seen[0].timeoutMs, 5000);
});
