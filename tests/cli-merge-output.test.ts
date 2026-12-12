import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { runMerge } from "../packages/screen2app/bin/merge-cmd.ts";
import { tmp } from "./helpers/cli-io.ts";

const cap = () => { const o: string[] = [], e: string[] = []; return { io: { stdout: { write: (s: string) => o.push(s) }, stderr: { write: (s: string) => e.push(s) } }, o: () => o.join(""), e: () => e.join("") }; };
const dir = (files: Record<string, string>) => { const d = tmp(); mkdirSync(d, { recursive: true }); for (const [k, v] of Object.entries(files)) writeFileSync(join(d, k), v); return d; };
const line = /^\d\d:\d\d:\d\d\.\d{3} (merge|done) /;

test("merge prints its status through the plain renderer; the merged text stays on stdout", () => {
  const [b, o, t] = [dir({ "a.txt": "x\n" }), dir({ "a.txt": "x\nmine\n" }), dir({ "a.txt": "x\n" })].map((d) => join(d, "a.txt"));
  const c = cap();
  assert.equal(runMerge([b, o, t], c.io), 0);
  assert.equal(c.o(), "x\nmine\n");
  const lines = c.e().trim().split("\n");
  assert.ok(lines.slice(0, -1).every((l) => line.test(l)), c.e());
  assert.equal(lines.at(-1), "merge: 1 file, 1 clean, 0 conflicts");
  assert.ok(!c.e().includes("\x1b"));
});

test("folders: conflicts are listed, exit 1; the plain lines carry no control codes", () => {
  const [b, o, t, out] = [dir({ "a.txt": "x\n" }), dir({ "a.txt": "x\nmine\n" }), dir({ "a.txt": "x\ntheirs\n" }), dir({})];
  const c = cap();
  assert.equal(runMerge([b, o, t, "-o", out], c.io), 1);
  assert.match(c.e(), /merge progress conflict: a\.txt/);
  assert.match(c.e(), /\nmerge: 1 files, 0 clean, 1 conflicts\n$/);
  assert.match(readFileSync(join(out, "a.txt"), "utf8"), /<<<<<<<|mine/);
});

test("merge refuses an unfinished screen2app folder; usage errors exit 2 through a failed event", () => {
  const [b, o, t, out] = [dir({}), dir({}), dir({}), dir({})];
  mkdirSync(join(o, ".screen2app"));
  const c = cap();
  assert.equal(runMerge([b, o, t, "-o", out], c.io), 2);
  assert.match(c.e(), /merge failed .*unfinished screen2app run: run screen2app again first/);
  const u = cap();
  assert.equal(runMerge(["only-one"], u.io), 2);
  assert.match(u.e(), /usage: screen2app merge/);
});
