// The generated tree of each example (paths, modes, sha256) equals the recorded listing in tests/golden.
import { test } from "node:test";
import assert from "node:assert/strict";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { tree, treeOf } from "./helpers/golden.ts";
import { mkTmp } from "./helpers/tmp.ts";

const root = resolve(import.meta.dirname, "..");

const bunOnPath = spawnSync("bun", ["--version"]).status === 0;

for (const rt of ["node", ...(bunOnPath ? ["bun"] : [])]) {
  for (const name of ["ledger", "pantry", "trailhead"]) {
    test(`generated ${name} tree equals the golden listing (app and .base) (${rt})`, () => {
      const out = join(mkTmp(join(tmpdir(), "tree-")), name);
      const env = { ...process.env, S2A_RUNTIME: rt };
      const r = spawnSync("bash", [join(root, "scripts/example.sh"), name, out], { encoding: "utf8", env });
      assert.equal(r.status, 0, r.stderr);
      const want = tree(name);
      assert.ok(want.length > 80);
      assert.deepEqual(treeOf(out), want);
      assert.deepEqual(treeOf(out + ".base"), want);
    });
  }
}
