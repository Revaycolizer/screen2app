// docs/android-forms.md: exists, linked, states the keyboard rule and the unchecked parts; no stale refusal text.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const read = (p: string) => readFileSync(join(root, p), "utf8");
const forms = existsSync(join(root, "docs/android-forms.md")) ? read("docs/android-forms.md") : "";

test("docs/android-forms.md exists and is under 100 lines", () => {
  assert.ok(existsSync(join(root, "docs/android-forms.md")));
  assert.ok(forms.split("\n").length - 1 <= 99);
});

test("android.md and limits.md link to android-forms.md", () => {
  for (const p of ["docs/android.md", "docs/limits.md"]) assert.ok(read(p).includes("](android-forms.md)"), p);
});

test("no doc says validated forms are refused on Android", () => {
  for (const p of ["docs/android.md", "docs/limits.md", "docs/cli.md", "README.md"])
    assert.ok(!/validated forms (are |is )?refused|validated forms exits? 1/i.test(read(p)), p);
});

test("android-forms.md names the flags, the 422 path and the targets", () => {
  for (const w of ["--validator", "--schemas", "422", "--target android", "x86_64"]) assert.ok(forms.includes(w), w);
});

test("android.md states the anchoring rule; android-forms.md the keyboard rule and the unchecked parts", () => {
  const a = read("docs/android.md");
  assert.ok(a.includes("anchored to the bottom edge"));
  assert.ok(!a.includes("keep their design position on a taller phone"));
  assert.ok(!read("docs/limits.md").includes("bottom bar can sit above"));
  assert.ok(/screen that scrolls keeps its design positions/i.test(a));
  assert.ok(/sheet drawn as a box rides with the bar below it/i.test(a));
  assert.ok(/only builtin number and integer fields get a numeric pad/i.test(forms));
  assert.ok(/no minimum or a negative minimum gets the text pad/i.test(forms));
  assert.ok(/last text field shows Done/i.test(forms));
  assert.ok(/plain and standard-schema fields get the text pad/i.test(forms));
  assert.ok(/URL data mode[^.]*not device-checked/.test(forms));
  assert.ok(/settings sheet: web shows a focus ring here \(most likely[^]*Android has no focus-visible state/i.test(a));
});

test("no stale taller-phone sentence; Pantry is stated as checked on the final runtime with its counts", () => {
  for (const p of ["README.md", "docs/android.md", "docs/limits.md", "docs/android-forms.md"]) {
    const t = read(p);
    assert.ok(!/keep(s)? their design position on a taller phone/i.test(t), p);
    assert.ok(!/Pantry[^.]*before the latest runtime changes/i.test(t), p);
  }
  for (const p of ["docs/android.md", "docs/limits.md"]) assert.ok(/Pantry[^.]*final runtime/i.test(read(p)), p);
  assert.ok(/6 re-checked rows: 2 faithful, 4 close, 0 wrong/.test(read("docs/android.md")));
});

test("android.md and limits.md say arm64 is the device default and x86_64 was seen to abort at launch", () => {
  for (const p of ["docs/android.md", "docs/limits.md"]) {
    const t = read(p);
    assert.ok(/arm64 is the device default/i.test(t), p);
    assert.ok(/x86_64 was seen to abort at launch on the tested image/i.test(t), p);
  }
});
