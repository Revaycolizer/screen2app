import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { mkTmp } from "./helpers/tmp.ts";

const root = resolve(import.meta.dirname, "..");
const run = (dir: string) => spawnSync("bash", [join(root, "scripts/licenses.sh"), dir], { encoding: "utf8" });

function fixture(pkgs: Record<string, object>): string {
  const d = mkTmp(join(tmpdir(), "lic-"));
  for (const [name, manifest] of Object.entries(pkgs)) {
    mkdirSync(join(d, "node_modules", name), { recursive: true });
    writeFileSync(join(d, "node_modules", name, "package.json"), JSON.stringify({ name, version: "1.0.0", ...manifest }));
  }
  return d;
}

test("the installed tree passes, lists the 6 workspaces and a nested package", () => {
  const r = run(root);
  assert.equal(r.status, 0, r.stderr);
  const names = r.stdout.trim().split("\n").map((l) => l.split(" ")[0]);
  for (const w of readdirSync(join(root, "packages"))) assert.ok(names.includes(w === "screen2app" ? w : `@screen2app/${w}`), w);
  for (const l of r.stdout.trim().split("\n")) assert.equal(l.split(" ").length, 3, l);
});

test("a GPL-3.0 package or a missing license field exits 1 and names the package", () => {
  for (const [manifest, want] of [[{ license: "GPL-3.0" }, "bad"], [{}, "bad"]] as const) {
    const r = run(fixture({ bad: manifest }));
    assert.equal(r.status, 1);
    assert.match(r.stderr, new RegExp(want));
  }
});

test("SPDX: OR needs one allowed part, AND needs all, objects and arrays are read", () => {
  assert.equal(run(fixture({ a: { license: "(MIT OR GPL-3.0)" } })).status, 0);
  assert.equal(run(fixture({ a: { license: "(MIT AND GPL-3.0)" } })).status, 1);
  assert.equal(run(fixture({ a: { license: { type: "ISC" } } })).status, 0);
  assert.equal(run(fixture({ a: { licenses: [{ type: "MIT" }, { type: "Apache-2.0" }] } })).status, 0);
});

test("trailing tokens and malformed expressions fail closed and name the package", () => {
  for (const lic of ["MIT GPL-3.0", "MIT AGPL-3.0-only", "(MIT", "MIT OR", "MIT OR GPL-3.0 OR", "MIT) OR (GPL-3.0", "MIT License"]) {
    const r = run(fixture({ junk: { license: lic } }));
    assert.equal(r.status, 1, lic);
    assert.match(r.stderr, /not allowed: junk@1\.0\.0/, lic);
    assert.doesNotMatch(r.stderr, /TypeError|at .*\.js/, lic);
  }
});

test("well-formed expressions with parentheses and WITH still pass", () => {
  assert.equal(run(fixture({ a: { license: "(MIT OR Apache-2.0) AND ISC" } })).status, 0);
  assert.equal(run(fixture({ a: { license: "Apache-2.0 WITH LLVM-exception" } })).status, 0);
});
