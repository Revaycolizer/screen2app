import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { runGenerate } from "../packages/screen2app/bin/run.ts";
import { failing, fakeIo, flags, ok, tmp } from "./helpers/cli-io.ts";

const env = { S2A_TEST_PACKAGE_JSON: "1", S2A_RETRY_BASE_MS: "1" };
const down = failing("npm error code ECONNRESET\nnpm error reset");
const kinds = (out: string) => out.trim().split("\n").map((l) => JSON.parse(l)).filter((e) => e.kind === "skipped" || e.kind === "success").map((e) => `${e.phase}:${e.kind}`);

async function failedFirst(out: string, ...x: string[]) {
  assert.equal(await runGenerate(flags(out, "--quiet", "--attempts", "1", ...x), fakeIo({ env, runner: down }).io), 4);
  writeFileSync(join(out, "sentinel.txt"), "kept\n");   // a fresh copy would wipe this
}

test("install failed -> re-run skips init and copy (events) and retries install", async () => {
  const out = tmp();
  await failedFirst(out);
  const t = fakeIo({ env, runner: ok });
  assert.equal(await runGenerate(flags(out, "--json"), t.io), 0, t.err());
  const k = kinds(t.out());
  assert.ok(k.includes("init:skipped") && k.includes("copy:skipped") && k.includes("install:success"), k.join());
  assert.ok(!k.includes("copy:success"));
  assert.ok(existsSync(join(out, "sentinel.txt")), "copy did not run again");
  assert.ok(!existsSync(join(out, ".screen2app", "state.json")), "state collapsed when done");
});

test("a changed design (other page size) starts fresh: files are written again", async () => {
  const out = tmp();
  await failedFirst(out);
  const t = fakeIo({ env, runner: ok });
  assert.equal(await runGenerate(flags(out, "--json", "--page-size", "3"), t.io), 0, t.err());
  assert.ok(kinds(t.out()).includes("copy:success"));
  assert.ok(!existsSync(join(out, "sentinel.txt")));
});

test("--fresh ignores the state", async () => {
  const out = tmp();
  await failedFirst(out);
  const t = fakeIo({ env, runner: ok });
  assert.equal(await runGenerate(flags(out, "--json", "--fresh"), t.io), 0);
  assert.ok(kinds(t.out()).includes("copy:success"));
  assert.ok(!existsSync(join(out, "sentinel.txt")));
});

test("an unreadable state file is ignored: fresh run", async () => {
  const out = tmp();
  await failedFirst(out);
  writeFileSync(join(out, ".screen2app", "state.json"), "{ not json");
  const t = fakeIo({ env, runner: ok });
  assert.equal(await runGenerate(flags(out, "--json"), t.io), 0);
  assert.ok(kinds(t.out()).includes("copy:success"));
});
