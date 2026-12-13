import assert from "node:assert/strict";
import { test } from "node:test";
import { header } from "../packages/screen2app/src/targets/one/jsx.ts";
import { oneConfig, resolveNative } from "../packages/screen2app/src/targets/one/native/config.ts";
import { example, withNative } from "./helpers/native.ts";

const titles: Record<string, string> = { pantry: "Pantry", ledger: "Ledger", trailhead: "Trailhead" };

test("flag off: one.config.ts is the old text for the three examples", () => {
  for (const [name, title] of Object.entries(titles)) {
    const want = `${header("One config", title)}\nexport default {\n  web: { defaultRenderMode: 'ssg' },\n}`;
    assert.equal(oneConfig(title), want, name);
    assert.equal(withNative(example(name), null).get("one.config.ts"), `${want}\n`, name);
  }
});

test("flag on (sample mode): app name and application id, no INTERNET", () => {
  const cfg = withNative(example("pantry")).get("one.config.ts")!;
  assert.match(cfg, /app: \{ name: "Pantry" \}/);
  assert.match(cfg, /applicationId: "dev\.screen2app\.pantry"/);
  assert.doesNotMatch(cfg, /INTERNET/);
  assert.ok(cfg.indexOf("app: {") < cfg.indexOf("web: {") && cfg.indexOf("web: {") < cfg.indexOf("native: {"));
});

test("flag on (URL mode): the INTERNET permission and the given names", () => {
  const cfg = withNative(example("pantry"), { dataUrl: "http://127.0.0.1:4173", appName: "Pantry Pro", androidId: "com.example.pantrypro" }).get("one.config.ts")!;
  assert.match(cfg, /permissions: \["INTERNET"\]/);
  assert.match(cfg, /name: "Pantry Pro"/);
  assert.match(cfg, /applicationId: "com\.example\.pantrypro"/);
});

test("a bad value throws before any file is made", () => {
  assert.throws(() => withNative(example("pantry"), { appName: 'Say "hi"' }), /app name/);
  assert.throws(() => withNative(example("pantry"), { androidId: "class.a" }), /reserved/);
  assert.throws(() => withNative(example("pantry"), { dataUrl: "ftp://h" }), /data URL/);
  assert.throws(() => resolveNative("Pantry", { platform: "ios" }), /android/);
  assert.equal(resolveNative("Pantry", undefined), undefined);
});

test("a validated design generates under the native flag", () => {
  const f = withNative(example("ledger"));
  assert.match(f.get("net.ts")!, /export const tap = createProblemTap\(/);
  for (const k of ["forms/ValidatedForm.tsx", "validation/config.ts", "native/sample.ts", "routes/_layout.native.tsx"]) assert.ok(f.has(k), k);
});

test("a title with no letters or digits cannot derive an id: it asks for --android-id", () => {
  for (const t of ["日本", "!!!"]) {
    assert.throws(() => resolveNative(t, { platform: "android", appName: "App" }), /--android-id/, t);
    assert.equal(resolveNative(t, { platform: "android", appName: "App", androidId: "dev.x.app" })?.androidId, "dev.x.app");
  }
  assert.equal(resolveNative("Screen", { platform: "android" })?.androidId, "dev.screen2app.screen");
});
