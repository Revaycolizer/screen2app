import { test } from "node:test";
import assert from "node:assert/strict";
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { mkTmp } from "./helpers/tmp.ts";

const root = resolve(import.meta.dirname, "..");
const pin = readFileSync(join(root, ".one-version"), "utf8").trim();

test(".one-version is a plain semver", () => {
  assert.match(pin, /^\d+\.\d+\.\d+$/);
});

test("the pinned version appears in no script, package, example or doc", () => {
  const paths = ["scripts", "packages", "examples", "README.md", "docs"].filter((p) => existsSync(join(root, p)));
  const r = spawnSync("grep", ["-rnIF", pin, ...paths, "--exclude-dir=node_modules"], { cwd: root, encoding: "utf8" });
  assert.equal(r.stdout.trim(), "");
});

test("one.sh without the binary exits 1 and says how to install it", () => {
  const d = mkTmp(join(tmpdir(), "one-"));
  mkdirSync(join(d, "scripts"));
  copyFileSync(join(root, "scripts/one.sh"), join(d, "scripts/one.sh"));
  const r = spawnSync("bash", ["scripts/one.sh", "--version"], { cwd: d, encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /run: npm run install:one/);
});

test("the installed binary reports the pinned version", { skip: !existsSync(join(root, ".cache/one/bin/one")) && "One not installed: npm run install:one" }, () => {
  const r = spawnSync("bash", [join(root, "scripts/one.sh"), "--version"], { encoding: "utf8" });
  assert.equal(r.stdout.trim(), `one v${pin}`);
});
