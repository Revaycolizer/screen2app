// The validated-field override ships only with validated apps; every other byte of the web tree stays.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { copyNative, copyNativeForms } from "../packages/screen2app/src/targets/one/runtime.ts";
import { root } from "./helpers/cli-io.ts";
import { example, withNative } from "./helpers/native.ts";
import { mkTmp } from "./helpers/tmp.ts";

const override = readFileSync(join(root, "packages/screen2app/src/targets/one/runtime/native/forms/ValidField.replace.tsx"), "utf8");
const body = override.slice(override.indexOf("\n") + 1);

test("ledger: forms/ValidField.tsx is the native override and differs from the web file", () => {
  const off = withNative(example("ledger"), null), on = withNative(example("ledger"));
  assert.ok(off.has("forms/ValidField.tsx"));
  assert.ok(on.get("forms/ValidField.tsx")!.endsWith(body));
  assert.notEqual(on.get("forms/ValidField.tsx"), off.get("forms/ValidField.tsx"));
});

test("pantry and trailhead get no native forms file and no validated field", () => {
  const forms = (m: Map<string, string>) => [...m.keys()].filter((p) => p.startsWith("forms/"));
  for (const n of ["pantry", "trailhead"]) {
    assert.deepEqual(forms(withNative(example(n))), forms(withNative(example(n), null)), n);
    assert.ok(!withNative(example(n)).has("forms/ValidField.tsx"), n);
  }
});

test("ledger: every flag-off path stays and only the replaced files differ", () => {
  const off = withNative(example("ledger"), null), on = withNative(example("ledger"));
  const changed: string[] = [];
  for (const [p, text] of off) {
    assert.ok(on.has(p), p);
    if (on.get(p) !== text) changed.push(p);
  }
  for (const p of changed) assert.match(p, /^(one\.config\.ts|net\.ts|ui\/.+|forms\/ValidField\.tsx)$/, p);
  assert.ok(changed.includes("forms/ValidField.tsx"));
});

test("copyNative has no forms key; copyNativeForms holds the one override", () => {
  assert.ok(![...copyNative().keys()].some((k) => k.startsWith("forms/")));
  assert.deepEqual([...copyNativeForms().keys()], ["forms/ValidField.tsx"]);
});

test("the three examples generate for android without an icon warning", () => {
  for (const n of ["ledger", "pantry", "trailhead"]) {
    const out = join(mkTmp(join(process.env.TMPDIR ?? "/tmp", "fe-")), "out");
    const r = spawnSync(process.execPath, [join(root, "packages/screen2app/bin/screen2app.ts"), join(root, "examples", n, "design.json"), "--out", out, "--target", "one", "--offline", "--plain", "--native", "android"], { encoding: "utf8" });
    assert.equal(r.status, 0, `${n}: ${r.stderr}`);
    assert.ok(!/icon "/.test(r.stderr), `${n}: ${r.stderr}`);
  }
});
