// docs/android.md: exists, names the flags, linked from README and limits, shell paths exist.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const read = (p: string) => readFileSync(join(root, p), "utf8");
const md = read("docs/android.md");

test("docs/android.md exists and is under 100 lines", () => {
  assert.ok(existsSync(join(root, "docs/android.md")));
  assert.ok(md.split("\n").length - 1 <= 99);
});

test("docs/android.md names the flags, the target and the SDK variable", () => {
  for (const w of ["--native android", "--app-name", "--android-id", "--data-url", "android-x86_64", "ANDROID_HOME"]) assert.ok(md.includes(w), w);
});

test("README.md and docs/limits.md link to docs/android.md", () => {
  assert.ok(read("README.md").includes("](docs/android.md)"));
  assert.ok(read("docs/limits.md").includes("](android.md)"));
});

test("paths in the shell blocks of docs/android.md exist", () => {
  for (const b of md.matchAll(/```sh\n([\s\S]*?)```/g))
    for (const m of b[1].matchAll(/(?:^|\s)((?:packages|scripts|examples)\/[\w./-]+)/g)) assert.ok(existsSync(join(root, m[1])), m[1]);
});

test("android.md names elevation among the shadow spellings tried", () => {
  assert.ok(/shadow spellings tried[^]*\belevation\b/i.test(md));
});
