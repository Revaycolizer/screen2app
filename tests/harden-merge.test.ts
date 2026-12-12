// Merge must not follow symlinks on read, nor write through one or outside out.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { mkTmp } from "./helpers/tmp.ts";

const root = new URL("..", import.meta.url).pathname;
const merge = (...a: string[]) => spawnSync("node", ["packages/screen2app/bin/screen2app.ts", "merge", ...a], { cwd: root, encoding: "utf8" });
const put = (d: string, f: string, v: string) => (mkdirSync(join(d, f, ".."), { recursive: true }), writeFileSync(join(d, f), v));

function fixture() {
  const w = mkTmp(join(process.env.TMPDIR ?? "/tmp", "hm-"));
  const [base, ours, theirs, out, outside] = ["base", "ours", "theirs", "out", "outside"].map((n) => join(w, "a", "b", n));
  for (const d of [base, ours, theirs, out]) put(d, "a.txt", "one\ntwo\n");
  put(outside, "secret.txt", "SECRET-OUTSIDE\n");
  return { base, ours, theirs, out, outside };
}

test("a file symlink in ours is skipped on read (nothing copied into out)", () => {
  const f = fixture();
  symlinkSync(join(f.outside, "secret.txt"), join(f.ours, "leak.txt"));
  const r = merge(f.base, f.ours, f.theirs, "-o", f.out);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(!existsSync(join(f.out, "leak.txt")), "leak.txt must not be created");
});

test("a symlinked directory inside out is refused: nothing lands outside", () => {
  const f = fixture();
  put(f.theirs, "linkdir/x.txt", "new\n");
  symlinkSync(f.outside, join(f.out, "linkdir"));
  const r = merge(f.base, f.ours, f.theirs, "-o", f.out);
  assert.equal(r.status, 2, r.stderr);
  assert.match(r.stderr, /symlink/);
  assert.ok(!existsSync(join(f.outside, "x.txt")), "wrote through the link");
  assert.equal(readFileSync(join(f.outside, "secret.txt"), "utf8"), "SECRET-OUTSIDE\n");
});

test("a symlinked file inside out is refused and its target is untouched", () => {
  const f = fixture();
  put(f.theirs, "t.txt", "new\n");
  symlinkSync(join(f.outside, "secret.txt"), join(f.out, "t.txt"));
  const r = merge(f.base, f.ours, f.theirs, "-o", f.out);
  assert.equal(r.status, 2, r.stderr);
  assert.equal(readFileSync(join(f.outside, "secret.txt"), "utf8"), "SECRET-OUTSIDE\n");
});
