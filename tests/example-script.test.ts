import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { mkTmp } from "./helpers/tmp.ts";

const root = resolve(import.meta.dirname, "..");
const script = join(root, "scripts/example.sh");

function count(dir: string): number {
  return readdirSync(dir).reduce((n, f) => {
    const p = join(dir, f);
    return n + (statSync(p).isDirectory() ? count(p) : 1);
  }, 0);
}

test("example.sh generates pantry into a given folder", () => {
  const out = join(mkTmp(join(tmpdir(), "ex-")), "pantry");
  const r = spawnSync("bash", [script, "pantry", out], { cwd: root, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  assert.ok(existsSync(join(out, "routes/index.tsx")));
  assert.ok(existsSync(join(out, ".screen2app")));
  assert.equal(count(out), 85);
});

test("example.sh with an unknown name exits 2 and lists the examples", () => {
  const r = spawnSync("bash", [script, "nope"], { cwd: root, encoding: "utf8" });
  assert.equal(r.status, 2);
  for (const n of ["ledger", "pantry", "trailhead"]) assert.ok((r.stdout + r.stderr).includes(n));
});

test("example.sh refuses a non-empty foreign outdir and leaves it alone", () => {
  const out = mkTmp(join(tmpdir(), "ex-foreign-"));
  writeFileSync(join(out, "notes.txt"), "keep me");
  const r = spawnSync("bash", [script, "pantry", out], { cwd: root, encoding: "utf8" });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /refusing to replace/);
  assert.equal(readFileSync(join(out, "notes.txt"), "utf8"), "keep me");
});

test("example.sh passes --force only for the default out/<name>", () => {
  const src = readFileSync(script, "utf8");
  assert.match(src, /\[ "\$out" = "\$ROOT\/out\/\$name" \] && force=\(--force\)/);
  assert.doesNotMatch(src, /--page-size 2 --force/);
});
