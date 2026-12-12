import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { generateToDir } from "../packages/screen2app/src/index.ts";
import { parseArgs, UsageError, validationExtra } from "../packages/screen2app/bin/flags.ts";
import { runGenerate } from "../packages/screen2app/bin/run.ts";
import { failing, fakeIo, flags, root, tmp, tree } from "./helpers/cli-io.ts";

const events = (s: string) => s.trim().split("\n").map((l) => JSON.parse(l));
const order = (ev: { phase: string }[]) => ev.map((e) => e.phase).filter((p, i, a) => a.indexOf(p) === i);

test("normal run: phases in the brief's order, install/build skipped, bytes equal the no-progress output", async () => {
  const out = tmp(), ref = tmp();
  const t = fakeIo();
  assert.equal(await runGenerate(flags(out, "--json"), t.io), 0, t.err());
  const ev = events(t.out());
  assert.deepEqual(order(ev), ["validate", "generate", "init", "copy", "install", "build", "done"]);
  assert.deepEqual(ev.filter((e) => e.kind === "skipped").map((e) => e.phase), ["install", "build"]);
  assert.equal(ev.at(-1).summary.files, ev.find((e) => e.phase === "copy" && e.kind === "start").message.match(/\d+/)[0] * 1);
  generateToDir(JSON.parse(readFileSync(root + "examples/pantry/design.json", "utf8")), ref, { target: "one", pageSize: 2 });
  assert.deepEqual(tree(out), tree(ref));
});

test("retried install: retry events carry attempt/of/delay, then success", async () => {
  let n = 0;
  const t = fakeIo({ env: { S2A_TEST_PACKAGE_JSON: "1", S2A_RETRY_BASE_MS: "2" }, runner: async () => (++n < 3 ? { code: 1, stderr: "npm error code ECONNRESET\nnpm error reset" } : { code: 0, stderr: "" }) });
  assert.equal(await runGenerate(flags(tmp(), "--json", "--attempts", "4"), t.io), 0, t.err());
  const r = events(t.out()).filter((e) => e.kind === "retry");
  assert.deepEqual(r.map((e) => [e.attempt, e.of]), [[2, 4], [3, 4]]);
  assert.ok(r.every((e) => e.delayMs >= 1 && /^ECONNRESET/.test(e.cause)));
});

test("failed install: permanent -> exit 3 with cause and hint; exhausted -> exit 4", async () => {
  const env = { S2A_TEST_PACKAGE_JSON: "1", S2A_RETRY_BASE_MS: "1" };
  const t = fakeIo({ env, runner: failing("npm error code E404\nnpm error 404 Not Found - GET /nope") });
  assert.equal(await runGenerate(flags(tmp(), "--json"), t.io), 3);
  const f = events(t.out()).at(-1);
  assert.deepEqual([f.phase, f.kind], ["install", "failed"]);
  assert.match(f.cause, /E404/);
  assert.match(f.hint, /package name/);
  const u = fakeIo({ env, runner: failing("npm error code ETIMEDOUT\nnpm error x") });
  assert.equal(await runGenerate(flags(tmp(), "--plain", "--attempts", "2"), u.io), 4);
  assert.match(u.err(), /gave up after 2 attempts/);
});

test("--offline: install skipped with the manual command in the summary, exit 0", async () => {
  const t = fakeIo({ env: { S2A_TEST_PACKAGE_JSON: "1" }, runner: failing("must not run") });
  assert.equal(await runGenerate(flags(tmp(), "--json", "--offline"), t.io), 0);
  const ev = events(t.out());
  assert.match(ev.find((e) => e.phase === "install").message, /^offline: run npm install in /);
  assert.match(ev.at(-1).summary.next[0], /npm install$/);
});

test("a bad design fails the validate phase with exit 1", async () => {
  const t = fakeIo();
  const f = flags(tmp(), "--json");
  f.rest[0] = root + "package.json";
  assert.equal(await runGenerate(f, t.io), 1);
  assert.deepEqual(events(t.out()).slice(-1).map((e) => [e.phase, e.kind]), [["validate", "failed"]]);
});

test("all output goes through progress: no console.* in bin/, src/ (generator), progress", () => {
  const dirs = ["packages/screen2app/bin", "packages/screen2app/src/core", "packages/screen2app/src/merge", "packages/screen2app/src/net", "packages/screen2app/src/index.ts", "packages/progress"];
  const r = spawnSync("grep", ["-rnE", "console\\.(log|error|warn|info)", "--include=*.ts", ...dirs], { cwd: root, encoding: "utf8" });
  assert.equal(r.status, 1, `grep found:\n${r.stdout}`);   // 1 = no match
});

test("flags: --validator/--schemas/--deps become options.extra.validation; bad values are usage errors", () => {
  const f = parseArgs(["d.json", "--validator", "standard-schema", "--schemas", "examples/pantry/design.json", "--deps", "zod@4.6.7,@scope/x@^1"]);
  assert.deepEqual(validationExtra(f), { validator: "standard-schema", schemas: "examples/pantry/design.json", deps: ["zod@4.6.7", "@scope/x@^1"] });
  assert.equal(validationExtra(parseArgs(["d.json"])), undefined);
  for (const bad of [["--validator", "joi"], ["--schemas", "nope.ts"], ["--deps", "zod"], ["--bogus", "1"], ["--attempts"]]) assert.throws(() => validationExtra(parseArgs(bad)), UsageError);
});
