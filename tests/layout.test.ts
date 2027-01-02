import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync, copyFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { mkTmp } from "./helpers/tmp.ts";

const root = resolve(import.meta.dirname, "..");
const json = (p: string) => JSON.parse(readFileSync(join(root, p), "utf8"));
// build output is not ours to police: One writes .one/ and dist/ next to an app (check-loc skips them too)
const SKIP = new Set(["node_modules", ".cache", "out", "scratch", ".git", ".one", "dist"]);
const BINARY = /\.(png|jpe?g|gif|webp|ico|woff2?)$/;

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (!BINARY.test(name)) out.push(p);
  }
  return out;
}
// generated files (the embedded copy of the generator, the icon font css) repeat other files: the files they come from are the ones to police
const files = walk(root).filter((f) => !/(^|\/)(package-lock\.json|bun\.lock)$/.test(f) && !/\.generated\.ts$/.test(f));
const rel = (f: string) => f.slice(root.length + 1);
// the generated icon font is base64: a name can turn up in it by chance
const hits = (re: RegExp, skipContent = /(\.sha256|icon-font(-android|-ttf)?\.css)$/) =>
  files.filter((f) => re.test(rel(f)) || (!skipContent.test(f) && re.test(readFileSync(f, "utf8"))));

test("root manifest: workspaces, author, engines, one pin", () => {
  const p = json("package.json");
  assert.deepEqual(p.workspaces, ["packages/*"]);
  assert.equal(p.author, "Revaycolizer");
  assert.equal(p.license, "MIT");
  assert.ok(p.engines.node);
  assert.equal(readFileSync(join(root, ".one-version"), "utf8").trim(), "3.32.1");
});

test("every package manifest is named, MIT and authored", () => {
  const dirs = readdirSync(join(root, "packages"));
  assert.equal(dirs.length, 7);
  for (const d of dirs) {
    const p = json(`packages/${d}/package.json`);
    assert.equal(p.name, d === "screen2app" ? "screen2app" : `@screen2app/${d}`);
    assert.equal(p.license, "MIT");
    assert.equal(p.author, "Revaycolizer");
    assert.ok(p.engines?.node, `${d} engines`);
  }
});

test("the screen2app bin exists and has a node shebang", () => {
  const p = json("packages/screen2app/package.json");
  const bin = join(root, "packages/screen2app", p.bin.screen2app);
  assert.ok(existsSync(bin));
  assert.ok(readFileSync(bin, "utf8").startsWith("#!/usr/bin/env node"));
});

test("no leftover old product names", () => {
  const re = new RegExp(["design" + "2?app", "d" + "2a"].join("|"), "i");
  assert.deepEqual(hits(re).map(rel), []);
});

test("no absolute home paths", () => {
  const re = new RegExp("/" + "home/");
  assert.deepEqual(hits(re).map(rel), []);
});

test("check-loc flags 101-line clock.ts and lock.ts, ignores package-lock.json and bun.lock", () => {
  const big = "x\n".repeat(101);
  for (const name of ["clock.ts", "lock.ts", "package-lock.json", "bun.lock"]) {
    const d = mkTmp(join(tmpdir(), "loc-"));
    writeFileSync(join(d, name), big);
    copyFileSync(join(root, "check-loc.sh"), join(d, "check-loc.sh"));
    const r = spawnSync("bash", ["check-loc.sh"], { cwd: d, encoding: "utf8" });
    assert.equal(r.status, name.endsWith(".ts") ? 1 : 0, name);
  }
});

test("check-loc counts a 101st line that has no final newline", () => {
  const d = mkTmp(join(tmpdir(), "loc-"));
  writeFileSync(join(d, "tail.ts"), "x\n".repeat(100) + "last");
  copyFileSync(join(root, "check-loc.sh"), join(d, "check-loc.sh"));
  const r = spawnSync("bash", ["check-loc.sh"], { cwd: d, encoding: "utf8" });
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /OVER 101 .*tail\.ts/);
});
