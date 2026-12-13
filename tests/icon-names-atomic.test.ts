// scripts/icon-names.sh changes nothing unless every data file is valid.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { root } from "./helpers/cli-io.ts";
import { mkTmp } from "./helpers/tmp.ts";

const FILES = [1, 2, 3, 4].map((i) => `iconnames-${i}.ts`);
const SENTINEL = (f: string) => `// sentinel ${f}\n`;

function setup(names: string[]) {
  const dir = mkTmp(join(process.env.TMPDIR ?? "/tmp", "ia-")), out = join(dir, "out"), list = join(dir, "list.ts");
  mkdirSync(out);
  for (const f of FILES) writeFileSync(join(out, f), SENTINEL(f));
  writeFileSync(list, `export const c={${names.map((n, i) => `"${n}":${i}`).join(",")}};`);
  const r = spawnSync("bash", [join(root, "scripts/icon-names.sh"), list], { encoding: "utf8", env: { ...process.env, ICON_OUT_DIR: out } });
  return { r, out };
}
const untouched = (out: string) => {
  assert.deepEqual(readdirSync(out).sort(), FILES);
  for (const f of FILES) assert.equal(readFileSync(join(out, f), "utf8"), SENTINEL(f), f);
};
const names = (prefix: string, n: number, pad = 0) => Array.from({ length: n }, (_, i) => `${prefix}${String(i).padStart(4, "0")}${"x".repeat(pad)}`);

test("a failing third file leaves all four files and the folder untouched", () => {
  // four quarters of 400 names in sorted order; only the third has names long enough to pass 95 lines
  const { r, out } = setup([...names("a", 400), ...names("b", 400), ...names("c", 400, 60), ...names("d", 400)]);
  assert.equal(r.status, 1, r.stderr);
  assert.match(r.stderr, /iconnames-3\.ts/);
  untouched(out);
});

test("a valid list rewrites the four files and leaves nothing else", () => {
  const { r, out } = setup(names("a", 400));
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(readdirSync(out).sort(), FILES);
  for (const f of FILES) assert.notEqual(readFileSync(join(out, f), "utf8"), SENTINEL(f), f);
});

test("a list with no names exits 1 and changes nothing", () => {
  const { r, out } = setup([]);
  assert.equal(r.status, 1);
  untouched(out);
});
