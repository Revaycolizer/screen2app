// Ctrl-C against a real child process, killed by its exact PID. Pause hooks are env-driven (see bin/testhooks.ts).
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { generateToDir } from "../packages/screen2app/src/index.ts";
import { readState } from "../packages/screen2app/bin/state.ts";
import { root, tmp, tree } from "./helpers/cli-io.ts";

const bin = root + "packages/screen2app/bin/screen2app.ts";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const until = async (f: () => boolean) => { for (let i = 0; i < 1000 && !f(); i++) await sleep(10); assert.ok(f(), "timed out waiting"); };
const alive = (pid: number) => { try { process.kill(pid, 0); return true; } catch { return false; } };

function start(out: string, env: Record<string, string> = {}) {
  const child = spawn("node", [bin, root + "examples/pantry/design.json", "--out", out, "--target", "one", "--page-size", "2", "--plain"], { env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
  let err = "";
  child.stderr.on("data", (d) => (err += d));
  const exit = new Promise<number | null>((r) => child.on("close", (code) => r(code)));
  return { child, exit, err: () => err };
}

test("Ctrl-C mid-copy: exit 130, file marker only, no state folder; re-run finishes with identical bytes", async () => {
  const out = tmp(), ref = tmp(), pause = join(tmp(), "pause");
  mkdirSync(join(pause, ".."), { recursive: true });
  const run = start(out, { S2A_TEST_PAUSE_AT: `5:${pause}` });
  await until(() => existsSync(pause));
  process.kill(run.child.pid!, "SIGINT");   // exact PID
  await sleep(50);
  writeFileSync(pause + ".go", "");
  assert.equal(await run.exit, 130, run.err());
  assert.ok(statSync(join(out, ".screen2app")).isFile(), "marker is the file, written first");
  assert.match(run.err(), /copy failed interrupted \(Ctrl-C\)/);
  const again = start(out);
  assert.equal(await again.exit, 0, again.err());
  generateToDir(JSON.parse(readFileSync(root + "examples/pantry/design.json", "utf8")), ref, { target: "one", pageSize: 2 });
  assert.deepEqual(tree(out), tree(ref));
});

test("Ctrl-C mid-install: exit 130, npm child gone, state kept; re-run retries install and finishes", async () => {
  const out = tmp(), clean = tmp(), pidFile = join(tmp(), "pid");
  mkdirSync(join(pidFile, ".."), { recursive: true });
  const slow = root + "tests/helpers/slow-installer.ts";
  const run = start(out, { S2A_TEST_PACKAGE_JSON: "1", S2A_NPM: slow, SLOW_PID_FILE: pidFile });
  await until(() => existsSync(pidFile) && readFileSync(pidFile, "utf8") !== "");
  const npmPid = Number(readFileSync(pidFile, "utf8"));
  process.kill(run.child.pid!, "SIGINT");
  assert.equal(await run.exit, 130, run.err());
  await until(() => !alive(npmPid));
  assert.ok(statSync(join(out, ".screen2app")).isDirectory());
  const s = readState(out)!;
  assert.deepEqual([s.phases.copy, s.phases.install], ["done", "failed"]);
  const env = { S2A_TEST_PACKAGE_JSON: "1", S2A_NPM: slow, SLOW_MODE: "ok" };
  const again = start(out, env);
  assert.equal(await again.exit, 0, again.err());
  assert.match(again.err(), /init skipped .*resuming/);
  assert.equal(await start(clean, env).exit, 0);
  assert.deepEqual(tree(out), tree(clean));
  assert.ok(statSync(join(out, ".screen2app")).isFile());
});
