import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { runGenerate } from "../packages/screen2app/bin/run.ts";
import type { Runner } from "../packages/screen2app/src/net/index.ts";
import { fakeIo, flags, tmp } from "./helpers/cli-io.ts";

const env = { S2A_TEST_PACKAGE_JSON: "1", S2A_RETRY_BASE_MS: "1" };
const kinds = (out: string) => out.trim().split("\n").map((l) => JSON.parse(l)).filter((e) => e.kind === "skipped" || e.kind === "success").map((e) => `${e.phase}:${e.kind}`);
/** npm "installs" (makes node_modules); `one` fails while `oneFails` is true */
const mk = (oneFails: boolean) => {
  const calls: string[] = [];
  const runner: Runner = async (cmd, o) => {
    calls.push(cmd[0]);
    if (cmd[0] === "one") return oneFails ? { code: 1, stderr: "boom" } : { code: 0, stderr: "" };
    mkdirSync(join(o.cwd, "node_modules"), { recursive: true });
    return { code: 0, stderr: "" };
  };
  return { calls, runner };
};

test("build failed after a good install -> re-run skips install", async () => {
  const out = tmp(), a = mk(true), b = mk(false);
  assert.equal(await runGenerate(flags(out, "--quiet", "--build"), fakeIo({ env, runner: a.runner }).io), 1);
  assert.deepEqual(a.calls, ["npm", "one"]);
  const t = fakeIo({ env, runner: b.runner });
  assert.equal(await runGenerate(flags(out, "--json", "--build"), t.io), 0, t.err());
  const k = kinds(t.out());
  assert.ok(k.includes("install:skipped") && !k.includes("install:success"), k.join());
  assert.deepEqual(b.calls, ["one"], "npm was not run again");
});

test("install done but node_modules gone -> install runs again", async () => {
  const out = tmp(), a = mk(true), b = mk(false);
  await runGenerate(flags(out, "--quiet", "--build"), fakeIo({ env, runner: a.runner }).io);
  (await import("node:fs")).rmSync(join(out, "node_modules"), { recursive: true });
  assert.equal(await runGenerate(flags(out, "--quiet", "--build"), fakeIo({ env, runner: b.runner }).io), 0);
  assert.deepEqual(b.calls, ["npm", "one"]);
});
