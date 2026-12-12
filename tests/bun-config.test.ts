// Tooling config: bunfig.toml, lockfile, tsconfig and package.json scripts stay consistent.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const read = (f: string) => readFileSync(join(root, f), "utf8");
const pkg = () => JSON.parse(read("package.json"));

test("bunfig.toml enables the scanner and the release-age rule", () => {
  const b = read("bunfig.toml");
  assert.match(b, /^\[install\.security\]\nscanner = "@socketsecurity\/bun-security-scanner"$/m);
  assert.match(b, /^minimumReleaseAge = 604800$/m);
});

test("the slow install-failure test carries an explicit timeout", () => {
  assert.match(read("tests/quickstart-script.test.ts"), /stops before building[^\n]*\{ timeout:/);
});

test("tooling devDependencies are pinned to exact versions", () => {
  const dev = pkg().devDependencies;
  for (const n of ["@socketsecurity/bun-security-scanner", "@types/bun", "@types/react"]) {
    assert.match(dev[n] ?? "", /^\d+\.\d+\.\d+$/, n);
  }
  assert.equal(pkg().engines.node, "^22.18.0 || >=24");
});

test("bun.lock exists", () => {
  assert.ok(existsSync(join(root, "bun.lock")));
  assert.match(read("bun.lock"), /"lockfileVersion"/);
});

test("tsconfig.json is strict and does not weaken checks", () => {
  const o = JSON.parse(read("tsconfig.json")).compilerOptions;
  assert.equal(o.strict, true);
  assert.equal(o.noEmit, true);
  assert.notEqual(o.skipLibCheck, true);
  assert.notEqual(o.noImplicitAny, false);
  assert.notEqual(o.strictNullChecks, false);
});

test("package.json scripts exist and the Bun ones start with bun", () => {
  const s = pkg().scripts;
  for (const n of ["test", "test:node", "typecheck", "fmt:check", "audit", "install:one", "example",
    "quickstart", "loc", "licenses"]) assert.ok(s[n], n);
  for (const n of ["test", "typecheck", "fmt:check", "audit"]) assert.match(s[n], /^bun /, n);
  assert.equal(s.test, "bun test ./tests/");
  assert.equal(s.check, undefined);
  assert.equal(s.fmt, undefined);
});
