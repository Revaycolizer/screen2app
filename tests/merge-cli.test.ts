// Merge on whole folders: idempotence over every file, and the screen2app merge CLI.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { getMergeAdapter } from "../packages/screen2app/src/index.ts";
import { mergeDirs, readTree } from "../packages/screen2app/src/merge/index.ts";
import { edit, group, read, scenario, SCREEN, type Doc } from "./helpers/regen.ts";

const adapter = getMergeAdapter("one");
const btns = (doc: Doc) => group(doc, "g-detail-btns");
const same = (a: Map<string, string>, b: Map<string, string>) => assert.deepEqual([...a].sort(), [...b].sort());
test("merge(base, base, theirs) == theirs and merge(base, ours, base) == ours over every file; stable", () => {
  const edits: ((d: Doc) => void)[] = [(d) => (btns(d).items[1].label = "Change"), (d) => btns(d).items.reverse(), (d) => (d.groups = d.groups.filter((g) => g.id !== "g-detail-dialog"))];
  for (const design of edits) {
    const s = scenario({ design });
    same(mergeDirs(s.base, s.base, s.theirs, adapter).files, readTree(s.theirs));
    same(mergeDirs(s.base, s.ours, s.base, adapter).files, readTree(s.ours));
    same(mergeDirs(s.base, s.ours, s.theirs, adapter).files, mergeDirs(s.base, s.ours, s.theirs, adapter).files);
  }
});

const cli = (...a: string[]) => spawnSync("node", ["packages/screen2app/bin/screen2app.ts", "merge", ...a], { cwd: new URL("..", import.meta.url).pathname, encoding: "utf8" });
test("CLI: folders with -o exit 0/1, three files print, usage and duplicate ids exit 2", () => {
  const a = scenario({ design: (d) => (btns(d).items[1].label = "Change") });
  const out = join(a.dir, "out");
  const ok = cli(a.base, a.ours, a.theirs, "-o", out);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stderr, /merge: \d+ files, \d+ clean, 0 conflicts/);
  assert.match(read(out), /label="Change"/);
  const f = (d: string) => join(d, SCREEN);
  const one = cli(f(a.base), f(a.ours), f(a.theirs));
  assert.equal(one.status, 0);
  assert.equal(one.stdout, read(out));
  const b = scenario({ design: (d) => (btns(d).items[0].label = "Take one") });
  const bad = cli(b.base, b.ours, b.theirs, "-o", join(b.dir, "out"));
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /conflict: screens\/DetailScreen\.tsx/);
  assert.match(read(join(b.dir, "out")), /<<<<<<< ours/);
  const usage = cli(a.base, a.ours, a.theirs);
  assert.equal(usage.status, 2);
  assert.match(usage.stderr, /usage: screen2app merge/);
  edit(a.ours, SCREEN, (x) => x.replace(/^( +<Chip part="chip-df".*\n)/m, "$1$1"));
  const dup = cli(a.base, a.ours, a.theirs, "-o", join(a.dir, "out2"));
  assert.equal(dup.status, 2);
  assert.match(dup.stderr, /duplicate part id p:chip-df in ours/);
});
