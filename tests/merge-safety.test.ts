// P1: folder merge never deletes the output folder; skipped dirs and binaries survive byte for byte.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { conflict } from "../packages/screen2app/src/merge/index.ts";
import { edit, group, read, scenario, SCREEN } from "./helpers/regen.ts";
import { mkTmp } from "./helpers/tmp.ts";

const root = new URL("..", import.meta.url).pathname;
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0xff, 0xfe, 0x00, 0x01]);
const put = (d: string, f: string, v: string | Buffer) => (mkdirSync(join(d, f, ".."), { recursive: true }), writeFileSync(join(d, f), v));
const merge = (...a: string[]) => spawnSync("node", ["packages/screen2app/bin/screen2app.ts", "merge", ...a], { cwd: root, encoding: "utf8" });

function trio() {
  const w = mkTmp(join(process.env.TMPDIR ?? tmpdir(), "msafe-"));
  const [base, ours, theirs] = ["base", "ours", "theirs"].map((n) => join(w, "a", "b", n));
  for (const d of [base, ours, theirs]) put(d, "a.txt", "one\ntwo\nthree\n");
  put(theirs, "a.txt", "one\ntwo\nTHREE\n");
  put(base, "gone.txt", "x\n"), put(ours, "gone.txt", "x\n");
  return { base, ours, theirs };
}

test("in-place merge (-o ours) keeps node_modules, .one and PNG bytes, applies edit and delete", () => {
  const { base, ours, theirs } = trio();
  put(ours, "node_modules/x/i.js", "vendor"), put(ours, ".one/v", "cache"), put(ours, "logo.png", PNG);
  put(base, "logo.png", PNG), put(theirs, "logo.png", PNG);
  const r = merge(base, ours, theirs, "-o", ours);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(readFileSync(join(ours, "node_modules/x/i.js"), "utf8"), "vendor");
  assert.equal(readFileSync(join(ours, ".one/v"), "utf8"), "cache");
  assert.ok(readFileSync(join(ours, "logo.png")).equals(PNG));
  assert.equal(readFileSync(join(ours, "a.txt"), "utf8"), "one\ntwo\nTHREE\n");
  assert.equal(existsSync(join(ours, "gone.txt")), false, "theirs dropped gone.txt, so the merge deletes it");
  assert.deepEqual(readdirSync(ours).filter((n) => n.includes(".tmp")), []);
});

test("refuses an output inside node_modules or .git and leaves it unchanged", () => {
  const { base, ours, theirs } = trio();
  const bad = join(ours, "node_modules", "pkg");
  const r = merge(base, ours, theirs, "-o", bad);
  assert.equal(r.status, 2);
  assert.equal(existsSync(bad), false);
});

test("a failing merge (duplicate ids) leaves the output folder untouched", () => {
  const a = scenario({ design: (d) => (group(d, "g-detail-btns").items[1].label = "Change") });
  edit(a.ours, SCREEN, (x) => x.replace(/^( +<Chip part="chip-df".*\n)/m, "$1$1"));
  const before = read(a.ours);
  put(a.ours, "node_modules/k", "k");
  assert.equal(merge(a.base, a.ours, a.theirs, "-o", a.ours).status, 2);
  assert.equal(read(a.ours), before);
  assert.equal(readFileSync(join(a.ours, "node_modules/k"), "utf8"), "k");
});

test("conflict markers carry CR in CRLF text and stay bare in LF text", () => {
  assert.deepEqual(conflict(["a\r"], ["b\r"]), ["<<<<<<< ours\r", "a\r", "=======\r", "b\r", ">>>>>>> theirs\r"]);
  assert.deepEqual(conflict(["a"], ["b"]), ["<<<<<<< ours", "a", "=======", "b", ">>>>>>> theirs"]);
});
