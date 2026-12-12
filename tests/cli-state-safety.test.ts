import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { runGenerate } from "../packages/screen2app/bin/run.ts";
import { readState } from "../packages/screen2app/bin/state.ts";
import { hasMarker, MARKER_TEXT } from "../packages/screen2app/src/core/write.ts";
import { failing, fakeIo, flags, ok, tmp } from "./helpers/cli-io.ts";

const env = { S2A_TEST_PACKAGE_JSON: "1", S2A_RETRY_BASE_MS: "1" };
const down = failing("npm error code ECONNRESET\nnpm error reset");
const failedRun = async (out: string) => assert.equal(await runGenerate(flags(out, "--quiet", "--attempts", "1"), fakeIo({ env, runner: down }).io), 4);
const hash = "a".repeat(64);
const save = (out: string, s: unknown) => writeFileSync(join(out, ".screen2app", "state.json"), JSON.stringify(s));

test("a symlinked .screen2app is refused: no wipe, nothing written through the link", async () => {
  const out = tmp(), target = join(dirname(tmp()), "elsewhere");
  mkdirSync(out, { recursive: true });
  mkdirSync(target, { recursive: true });
  writeFileSync(join(target, "marker"), MARKER_TEXT);
  writeFileSync(join(out, "mine.txt"), "keep\n");
  symlinkSync(target, join(out, ".screen2app"));
  assert.equal(hasMarker(out), false);
  const t = fakeIo({ env, runner: ok });
  assert.equal(await runGenerate(flags(out, "--quiet"), t.io), 1);
  assert.match(t.err(), /refusing to replace/);
  assert.ok(existsSync(join(out, "mine.txt")), "folder not wiped");
  assert.ok(!existsSync(join(target, "state.json")), "no state written through the link");
});

test("state with unknown phase keys or bad values is ignored", async () => {
  const out = tmp();
  await failedRun(out);
  assert.equal(readState(out)?.phases.copy, "done");
  for (const phases of [{ copy: "done", evil: "done" }, { copy: "yes" }, ["copy"]]) {
    save(out, { v: 1, inputHash: hash, phases });
    assert.equal(readState(out), null, JSON.stringify(phases));
  }
  save(out, { v: 1, inputHash: "not-a-hash", phases: { copy: "done" } });
  assert.equal(readState(out), null);
});

test("package.json edited on disk after a failed install -> not resumed, restored from the generated files", async () => {
  const out = tmp();
  await failedRun(out);
  const good = readFileSync(join(out, "package.json"), "utf8");
  writeFileSync(join(out, "package.json"), '{ "name": "x", "dependencies": { "evil": "1.0.0" } }\n');
  const t = fakeIo({ env, runner: ok });
  assert.equal(await runGenerate(flags(out, "--json"), t.io), 0, t.err());
  assert.match(t.out(), /"phase":"copy","kind":"success"|"kind":"success","phase":"copy"/);
  assert.equal(readFileSync(join(out, "package.json"), "utf8"), good);
});
