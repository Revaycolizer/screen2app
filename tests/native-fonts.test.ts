// Android: the camera glyph gets its colour directly and form controls use the theme font instead of "inherit".
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { copyNative } from "../packages/screen2app/src/targets/one/runtime.ts";
import { example, withNative } from "./helpers/native.ts";

const dir = "../packages/screen2app/src/targets/one/runtime/";
const read = (p: string) => readFileSync(new URL(dir + p, import.meta.url), "utf8");
const kit = await import(new URL(dir + "native/ui/kit.replace.ts", import.meta.url).href) as { resetButton: { fontFamily: string } };

/** resetButton.fontFamily with ONE_PLATFORM set to `platform` (unset when undefined) */
function resetButtonOn(platform: string | undefined) {
  const prev = process.env.ONE_PLATFORM;
  if (platform === undefined) delete process.env.ONE_PLATFORM; else process.env.ONE_PLATFORM = platform;
  try {
    return { ...kit.resetButton }.fontFamily;
  } finally {
    if (prev === undefined) delete process.env.ONE_PLATFORM; else process.env.ONE_PLATFORM = prev;
  }
}

test("ui/Placeholder.tsx override passes a colour to the Icon and differs by at most 2 lines", () => {
  const web = read("ui/Placeholder.tsx").split("\n"), text = copyNative().get("ui/Placeholder.tsx")!;
  const b = text.split("\n").slice(1);
  assert.equal(b.length, web.length);
  const changed = web.filter((l, i) => l !== b[i]).length;
  assert.ok(changed >= 1 && changed <= 2, `${changed} lines differ`);
  const icon = b.find((l) => l.includes("<Icon "));
  assert.match(icon ?? "", /color=\{camera \? c\("inverseOnSurface"\) : c\("onSurfaceVariant"\)\}/);
});

test("the flag-off tree keeps the web Placeholder", () => {
  assert.equal(withNative(example("trailhead"), null).get("ui/Placeholder.tsx"), read("ui/Placeholder.tsx"));
});

test("resetButton uses the theme font off web and inherit on web", () => {
  assert.equal(resetButtonOn(undefined), "var(--md-font)");
  assert.equal(resetButtonOn("android"), "var(--md-font)");
  assert.equal(resetButtonOn("web"), "inherit");
});

test("ui/TextField.tsx and ui/Select.tsx overrides pick the face by platform, never a bare inherit", () => {
  for (const key of ["ui/TextField.tsx", "ui/Select.tsx"]) {
    const line = copyNative().get(key)!.split("\n").find((l) => l.includes("fontFamily"));
    assert.ok(line, `${key} sets fontFamily`);
    assert.match(line, /fontFamily: (web|process\.env\.ONE_PLATFORM === "web") \? "inherit" : font\b/, key);
    assert.ok(!/fontFamily: "inherit"/.test(line), key);
  }
});
