import { test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { mkTmp } from "./helpers/tmp.ts";

const root = resolve(import.meta.dirname, "..");

// a repo copy whose One is a stub that records what it was asked to do (no download)
function fakeRepo(): string {
  const d = mkTmp(join(tmpdir(), "qs-"));
  mkdirSync(join(d, "scripts"));
  for (const f of ["quickstart.sh", "install-one.sh", "example.sh", "one.sh"]) copyFileSync(join(root, "scripts", f), join(d, "scripts", f));
  copyFileSync(join(root, ".one-version"), join(d, ".one-version"));
  for (const l of ["packages", "examples", "node_modules"]) symlinkSync(join(root, l), join(d, l));
  const bin = join(d, ".cache/one/bin");
  mkdirSync(bin, { recursive: true });
  const ver = readFileSync(join(root, ".one-version"), "utf8").trim();
  writeFileSync(join(bin, "one"), `#!/bin/sh\n[ "$1" = "--version" ] && { echo "one v${ver}"; exit 0; }\necho "$PWD $*" >> "${d}/one.log"\n`);
  chmodSync(join(bin, "one"), 0o755);
  return d;
}
const run = (d: string) => spawnSync("bash", [join(d, "scripts/quickstart.sh")], { cwd: d, encoding: "utf8" });

test("quickstart installs, generates pantry, builds it and prints the next command", () => {
  const d = fakeRepo();
  const r = run(d);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(existsSync(join(d, "out/pantry/routes/index.tsx")));
  assert.ok(existsSync(join(d, "out/pantry/.screen2app")));
  const log = readFileSync(join(d, "one.log"), "utf8").trim().split("\n");
  assert.equal(log.length, 1);
  assert.ok(log[0].endsWith("/out/pantry build"), log[0]);
  assert.match(r.stdout, /cd out\/pantry && bash \.\.\/\.\.\/scripts\/one\.sh dev/);
});

test("quickstart runs again on the same folder (idempotent)", () => {
  const d = fakeRepo();
  assert.equal(run(d).status, 0);
  const r = run(d);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /already installed/);
});

test("the root manifest wires `quickstart` to the script", () => {
  const p = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  assert.equal(p.scripts.quickstart, "bash scripts/quickstart.sh");
});

test("quickstart stops before building when the install step fails", { timeout: 60_000 }, () => {
  const d = fakeRepo();
  writeFileSync(join(d, ".one-version"), "0.0.0\n");   // stub no longer matches: the installer must run, and cannot
  const r = spawnSync("bash", [join(d, "scripts/quickstart.sh")], { cwd: d, encoding: "utf8", env: { ...process.env, PATH: "/nonexistent:/usr/bin:/bin", HTTPS_PROXY: "http://127.0.0.1:9", https_proxy: "http://127.0.0.1:9" } });
  assert.notEqual(r.status, 0);
  assert.equal(existsSync(join(d, "out")), false);
});
