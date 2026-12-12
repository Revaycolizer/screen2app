import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { generateToDir } from "../packages/screen2app/src/index.ts";
import { checkReplace } from "../packages/screen2app/src/core/write.ts";
import { readTree } from "../packages/screen2app/src/merge/files.ts";
import { readState } from "../packages/screen2app/bin/state.ts";
import { runGenerate } from "../packages/screen2app/bin/run.ts";
import { failing, fakeIo, flags, root, tmp, tree } from "./helpers/cli-io.ts";

const OLD_BYTES = "screen2app generated folder: the generator may replace it.\n";
const failEnv = { S2A_TEST_PACKAGE_JSON: "1", S2A_RETRY_BASE_MS: "1" };

test("fresh output has the file marker with the exact old bytes (out and .base)", async () => {
  const out = tmp();
  assert.equal(await runGenerate(flags(out, "--quiet"), fakeIo().io), 0);
  for (const d of [out, out + ".base"]) {
    assert.ok(statSync(join(d, ".screen2app")).isFile());
    assert.equal(readFileSync(join(d, ".screen2app"), "utf8"), OLD_BYTES);
  }
});

test("an unfinished run leaves the folder marker + state; .base keeps the file marker", async () => {
  const out = tmp();
  const t = fakeIo({ env: failEnv, runner: failing("npm error code E404\nnpm error 404 nope") });
  assert.equal(await runGenerate(flags(out, "--quiet"), t.io), 3);
  const m = join(out, ".screen2app");
  assert.ok(statSync(m).isDirectory());
  assert.equal(readFileSync(join(m, "marker"), "utf8"), OLD_BYTES);
  const s = readState(out)!;
  assert.deepEqual([s.v, s.phases.copy, s.phases.install], [1, "done", "failed"]);
  assert.match(s.error!, /E404/);
  assert.ok(statSync(join(out + ".base", ".screen2app")).isFile());
});

test("done collapses back to the file: tree equals the no-progress output", async () => {
  const out = tmp(), ref = tmp();
  assert.equal(await runGenerate(flags(out, "--quiet"), fakeIo().io), 0);
  generateToDir(JSON.parse(readFileSync(root + "examples/pantry/design.json", "utf8")), ref, { target: "one", pageSize: 2 });
  assert.deepEqual(tree(out), tree(ref));
  assert.deepEqual(tree(out + ".base"), tree(ref + ".base"));
});

test("checkReplace accepts the file and the folder marker, and refuses a folder without `marker`", () => {
  const [a, b, c] = [tmp(), tmp(), tmp()];
  mkdirSync(a, { recursive: true }); writeFileSync(join(a, ".screen2app"), OLD_BYTES); writeFileSync(join(a, "x"), "1");
  mkdirSync(join(b, ".screen2app"), { recursive: true }); writeFileSync(join(b, ".screen2app", "marker"), OLD_BYTES); writeFileSync(join(b, "x"), "1");
  mkdirSync(join(c, ".screen2app"), { recursive: true }); writeFileSync(join(c, "x"), "1");
  checkReplace(a);
  checkReplace(b);
  assert.throws(() => checkReplace(c), /no \.screen2app marker/);
});

test("merge reads no .screen2app (file or folder): it is never part of a tree", () => {
  const [a, b] = [tmp(), tmp()];
  mkdirSync(a, { recursive: true }); writeFileSync(join(a, ".screen2app"), OLD_BYTES); writeFileSync(join(a, "x.txt"), "1\n");
  mkdirSync(join(b, ".screen2app"), { recursive: true }); writeFileSync(join(b, ".screen2app", "state.json"), "{}"); writeFileSync(join(b, "x.txt"), "1\n");
  assert.deepEqual([...readTree(a).keys()], ["x.txt"]);
  assert.deepEqual([...readTree(b).keys()], ["x.txt"]);
});
