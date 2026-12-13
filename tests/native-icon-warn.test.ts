// Icon names Android does not know warn at generate time; the run still succeeds.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { RUNTIME_ICONS } from "../packages/screen2app/src/targets/one/fonts.ts";
import { knownIcon } from "../packages/screen2app/src/targets/one/native/icons.ts";
import { root } from "./helpers/cli-io.ts";
import { mkTmp } from "./helpers/tmp.ts";

const bin = join(root, "packages/screen2app/bin/screen2app.ts");
const dataDir = join(root, "packages/screen2app/src/targets/one/native");
const tmp = () => mkTmp(join(process.env.TMPDIR ?? "/tmp", "iw-"));
const design = (name: string, from?: string, to?: string) => {
  const text = readFileSync(join(root, "examples", name, "design.json"), "utf8");
  const f = join(tmp(), "design.json");
  writeFileSync(f, from ? text.replace(`"${from}"`, `"${to}"`) : text);
  return f;
};
const gen = (d: string, ...x: string[]) => {
  const out = join(tmp(), "out");
  const r = spawnSync(process.execPath, [bin, d, "--out", out, "--target", "one", "--offline", "--plain", ...x], { encoding: "utf8" });
  return { ...r, out };
};
const ANDROID = ["--native", "android"];

test("an unknown but well-formed icon name warns, exits 0 and still generates the files", () => {
  const r = gen(design("pantry", "shopping_cart", "zz_not_an_icon"), ...ANDROID);
  assert.equal(r.status, 0, r.stderr);
  for (const w of ["zz_not_an_icon", "Android", "is not a Material Symbols icon"]) assert.ok(r.stderr.includes(w), w);
  assert.ok(!/lowercase/.test(r.stderr), "must not give the format advice");
  for (const f of ["IconAndroid.tsx", "IconGuard.tsx"]) assert.ok(readdirSync(join(r.out, "ui")).includes(f), f);
});

test("pantry and trailhead give no icon warning", () => {
  for (const n of ["pantry", "trailhead"]) {
    const r = gen(design(n), ...ANDROID);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(!/icon "/.test(r.stderr), `${n}: ${r.stderr}`);
  }
});

test("flag off: the unknown name does not warn", () => {
  const r = gen(design("pantry", "shopping_cart", "zz_not_an_icon"));
  assert.equal(r.status, 0, r.stderr);
  assert.ok(!r.stderr.includes("zz_not_an_icon"));
});

test("a name failing the format rule still warns with the format sentence", () => {
  const r = gen(design("pantry", "shopping_cart", "Shopping Cart"), ...ANDROID);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stderr, /icon "Shopping Cart" is not a Material Symbols name \(lowercase letters, digits, _\)/);
});

test("every runtime icon is known, and the data matches the installed list when one is given", () => {
  for (const n of RUNTIME_ICONS) assert.ok(knownIcon(n), n);
  assert.ok(!knownIcon("zz_not_an_icon"));
  const list = process.env.ONE_ICON_LIST;
  if (!list) return;
  const out = tmp();
  const r = spawnSync("bash", [join(root, "scripts/icon-names.sh"), list], { encoding: "utf8", env: { ...process.env, ICON_OUT_DIR: out } });
  assert.equal(r.status, 0, r.stderr);
  for (const f of readdirSync(out)) assert.equal(readFileSync(join(out, f), "utf8"), readFileSync(join(dataDir, f), "utf8"), f);
});

test("every icon data file has at most 99 lines", () => {
  const files = readdirSync(dataDir).filter((f) => /^iconnames-\d\.ts$/.test(f));
  assert.equal(files.length, 4);
  for (const f of files) assert.ok(readFileSync(join(dataDir, f), "utf8").split("\n").length <= 99, f);
});

test("the script exits 1 when a file would pass 95 lines, and 2 without an argument", () => {
  const dir = tmp(), list = join(dir, "list.ts");
  const names = Array.from({ length: 4000 }, (_, i) => `"a${String(i).padStart(4, "0")}_${"x".repeat(40)}":${i}`);
  writeFileSync(list, `export const c={${names.join(",")}};`);
  const out = join(dir, "out");
  mkdirSync(out);
  const r = spawnSync("bash", [join(root, "scripts/icon-names.sh"), list], { encoding: "utf8", env: { ...process.env, ICON_OUT_DIR: out } });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /iconnames-1\.ts/);
  const u = spawnSync("bash", [join(root, "scripts/icon-names.sh")], { encoding: "utf8" });
  assert.equal(u.status, 2);
  assert.match(u.stderr, /usage/);
});
