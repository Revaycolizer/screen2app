import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

const bin = resolve(import.meta.dirname, "../packages/screen2app/bin/screen2app.ts");
const run = (...a: string[]) => spawnSync(process.execPath, [bin, ...a], { encoding: "utf8" });

for (const flag of ["--help", "-h"]) {
  test(`${flag} prints usage on stdout and exits 0`, () => {
    const r = run(flag);
    assert.equal(r.status, 0);
    assert.ok(r.stdout.startsWith("usage: screen2app <design.json>"), r.stdout);
  });
}

test("no arguments still exits 1 with the usage on stderr", () => {
  const r = run();
  assert.equal(r.status, 1);
  assert.ok(r.stderr.includes("usage: screen2app <design.json>"), r.stderr);
});
