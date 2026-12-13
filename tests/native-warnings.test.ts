// Icon warnings are returned to the caller; only the command line prints them.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { generate, generateToDir } from "../packages/screen2app/src/index.ts";
import { root } from "./helpers/cli-io.ts";
import { example, NATIVE } from "./helpers/native.ts";
import { mkTmp } from "./helpers/tmp.ts";

const FORMAT = 'icon "Shopping Cart" is not a Material Symbols name (lowercase letters, digits, _); it will not draw on Android';
const UNKNOWN = 'icon "zz_not_an_icon" is not a Material Symbols icon; it will draw as an empty box on Android';
const bin = join(root, "packages/screen2app/bin/screen2app.ts");
const bad = (to: string) => JSON.parse(JSON.stringify(example("pantry")).replace('"shopping_cart"', `"${to}"`));
const opts = (native: boolean) => ({ target: "one", pageSize: 2, extra: native ? { native: NATIVE } : {} });

test("generate returns the warning and never writes to stderr", () => {
  const real = process.stderr.write.bind(process.stderr), seen: string[] = [];
  process.stderr.write = ((c: string) => { seen.push(String(c)); return true; }) as typeof process.stderr.write;
  let warnings: string[] = [];
  try { warnings = generate(bad("Shopping Cart"), opts(true)).warnings; } finally { process.stderr.write = real; }
  assert.deepEqual(warnings, [FORMAT]);
  assert.deepEqual(seen, []);
});

test("flag off and the examples give no warnings", () => {
  assert.deepEqual(generate(bad("Shopping Cart"), opts(false)).warnings, []);
  for (const n of ["pantry", "trailhead", "ledger"]) assert.deepEqual(generate(example(n), opts(true)).warnings, [], n);
});

test("generateToDir returns the same warnings", () => {
  const out = join(mkTmp(join(process.env.TMPDIR ?? "/tmp", "wd-")), "app");
  assert.deepEqual(generateToDir(bad("Shopping Cart"), out, opts(true)).warnings, [FORMAT]);
});

function cli(to: string, ...x: string[]) {
  const dir = mkTmp(join(process.env.TMPDIR ?? "/tmp", "wc-")), file = join(dir, "design.json");
  writeFileSync(file, JSON.stringify(bad(to)));
  return spawnSync(process.execPath, [bin, file, "--out", join(dir, "out"), "--target", "one", "--offline", "--plain", ...x], { encoding: "utf8" });
}
const between = (err: string, line: string) => new RegExp(`generate start[^\\n]*\\n${line.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\n[^\\n]*generate success`).test(err);

test("the command line prints each warning once, between generate start and success", () => {
  for (const [to, line] of [["Shopping Cart", FORMAT], ["zz_not_an_icon", UNKNOWN]]) {
    const r = cli(to, "--native", "android");
    assert.equal(r.status, 0, r.stderr);
    assert.ok(r.stderr.includes(`screen2app: ${line}\n`), r.stderr);
    assert.ok(between(r.stderr, `screen2app: ${line}`), r.stderr);
    assert.equal(r.stderr.split(line).length, 2, "printed once");
  }
});

test("flag off: the command line prints no icon warning", () => {
  const r = cli("zz_not_an_icon");
  assert.equal(r.status, 0, r.stderr);
  assert.ok(!/icon "/.test(r.stderr), r.stderr);
});

test("no generator source writes to stderr", () => {
  const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
  for (const f of ["targets", "core"].flatMap((d) => walk(join(root, "packages/screen2app/src", d)))) {
    assert.ok(!readFileSync(f, "utf8").includes("process.stderr"), f);
  }
});
