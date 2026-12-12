// The generator never wipes a folder it did not make.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { mkTmp } from "./helpers/tmp.ts";

const root = new URL("..", import.meta.url).pathname;
const gen = (out: string, ...x: string[]) =>
  spawnSync("node", ["packages/screen2app/bin/screen2app.ts", "examples/pantry/design.json", "--out", out, "--target", "one", "--page-size", "2", ...x], { cwd: root, encoding: "utf8" });
const tmp = () => join(mkTmp(join(process.env.TMPDIR ?? "/tmp", "ho-")), "a", "b");

test("non-empty out without marker is refused, files survive; --force replaces", () => {
  const out = tmp();
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, "notes.txt"), "precious\n");
  const r = gen(out);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /refusing to replace .*marker/);
  assert.equal(readFileSync(join(out, "notes.txt"), "utf8"), "precious\n");
  assert.equal(gen(out, "--force").status, 0);
  assert.ok(!existsSync(join(out, "notes.txt")));
});

test("a generated folder (marker) regenerates; an empty or new folder is fine", () => {
  const out = tmp();
  assert.equal(gen(out).status, 0);
  assert.equal(readFileSync(join(out, ".screen2app"), "utf8"), "screen2app generated folder: the generator may replace it.\n");
  assert.equal(readFileSync(join(out + ".base", ".screen2app"), "utf8"), readFileSync(join(out, ".screen2app"), "utf8"));
  assert.equal(gen(out).status, 0);
  const empty = tmp();
  mkdirSync(empty, { recursive: true });
  assert.equal(gen(empty).status, 0);
});

test("the .base sibling is guarded too, and cwd is never replaced even with --force", () => {
  const out = tmp();
  mkdirSync(out + ".base", { recursive: true });
  writeFileSync(join(out + ".base", "keep.txt"), "x\n");
  assert.equal(gen(out).status, 1);
  assert.ok(existsSync(join(out + ".base", "keep.txt")));
  const r = gen(root, "--force");
  assert.equal(r.status, 1);
  assert.match(r.stderr, /working or home folder/);
});
