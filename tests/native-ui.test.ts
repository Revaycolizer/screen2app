// The native UI overrides are copies of web files with one small change each; nothing else is overridden.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { copyNative } from "../packages/screen2app/src/targets/one/runtime.ts";
import { c, variantStyle } from "../packages/screen2app/src/targets/one/runtime/ui/kit.ts";
import { example, withNative } from "./helpers/native.ts";

const web = (p: string) => readFileSync(new URL(`../packages/screen2app/src/targets/one/runtime/${p}`, import.meta.url), "utf8");
const replaced = () => [...copyNative().keys()].filter((p) => withNative(example("pantry"), null).has(p)).sort();

const ORIGINAL = ["ui/Button.tsx", "ui/ExtendedFab.tsx", "ui/Fab.tsx", "ui/IconButton.tsx", "ui/Tabs.tsx"];
const BOUND: Record<string, number> = { "ui/Button.tsx": 8 };
const others = () => readdirSync(new URL(".", import.meta.url)).filter((f) => /^native-.*\.test\.ts$/.test(f) && f !== "native-ui.test.ts")
  .map((f) => readFileSync(new URL(f, import.meta.url), "utf8")).join("\n");

test("the five original overrides stay and every other override has its own test", () => {
  assert.ok(ORIGINAL.every((p) => replaced().includes(p)));
  const text = others();
  for (const p of replaced().filter((q) => !ORIGINAL.includes(q))) assert.ok(text.includes(p), `${p} has no test of its own`);
});

test("each original override changes a bounded number of lines of the web file", () => {
  const on = copyNative();
  for (const p of ORIGINAL) {
    const a = web(p).split("\n"), b = on.get(p)!.split("\n").slice(1);
    assert.equal(b.length, a.length, p);
    const changed = a.filter((line, i) => line !== b[i]).length;
    assert.ok(changed >= 1 && changed <= (BOUND[p] ?? 2), `${p}: ${changed} lines differ`);
  }
});

test("the web tree does not carry the overrides", () => {
  const off = withNative(example("pantry"), null);
  for (const p of replaced()) assert.equal(off.get(p), web(p), p);
});

test("IconButton and ExtendedFab pass the variant text colour to the glyph", () => {
  const on = copyNative();
  assert.ok(variantStyle("filled").color, "the filled variant has a text colour");
  for (const v of ["tonal", "text"]) assert.notEqual(variantStyle(v).color, c("onSurface"), `${v} variant colour`);
  for (const p of ["ui/IconButton.tsx", "ui/ExtendedFab.tsx"]) {
    assert.match(on.get(p) ?? "", /<Icon [^>]*color=\{variantStyle\(variant\)\.color\}/, p);
  }
});

test("Tabs scrolls on web and not otherwise", () => {
  const line = copyNative().get("ui/Tabs.tsx")!.split("\n").find((l) => l.includes("overflowX"));
  assert.ok(line, "overflowX is set through the platform switch");
  const m = line.match(/overflowX: (process\.env\.ONE_PLATFORM === "web" \? "auto" : undefined)/);
  assert.ok(m, line);
  const prev = process.env.ONE_PLATFORM;
  try {
    process.env.ONE_PLATFORM = "web";
    assert.equal(new Function("process", `return ${m[1]}`)(process), "auto");
    process.env.ONE_PLATFORM = "android";
    assert.equal(new Function("process", `return ${m[1]}`)(process), undefined);
  } finally {
    if (prev === undefined) delete process.env.ONE_PLATFORM; else process.env.ONE_PLATFORM = prev;
  }
});

test("the flag-off tree has none of the overrides", () => {
  const off = withNative(example("pantry"), null);
  for (const p of ["ui/IconButton.tsx", "ui/ExtendedFab.tsx", "ui/Tabs.tsx"]) {
    assert.equal(off.get(p), web(p), p);
    assert.ok(!off.get(p)!.includes("Android:"), p);
  }
});
