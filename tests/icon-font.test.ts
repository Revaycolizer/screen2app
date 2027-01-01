// The icon font of a native build for Linux: checked, embedded in the theme, and the Icon picks it off Android.
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { test } from "node:test";
import { parseArgs, UsageError } from "../packages/screen2app/bin/flags.ts";
import { nativeExtra } from "../packages/screen2app/bin/nativeflags.ts";
import { generate } from "../packages/screen2app/src/index.ts";
import { checkIconFont, embedIconFont } from "../packages/screen2app/src/targets/one/native/iconfont.ts";
import { example, NATIVE } from "./helpers/native.ts";

const TTF = Uint8Array.from([0, 1, 0, 0, 9, 9, 9, 9]);
const dir = mkdtempSync(join(tmpdir(), "s2a-font-"));
const file = (name: string, bytes: Uint8Array) => { const p = join(dir, name); writeFileSync(p, bytes); return p; };
const f = (...x: string[]) => parseArgs(["d.json", "--out", "o", "--target", "one", ...x]);
const gen = (extra: Record<string, unknown>, family: string | null = "Material Symbols Outlined") =>
  generate(example("pantry"), { target: "one", iconFontFamily: family ?? undefined, extra: { native: { ...NATIVE, ...extra } } }).files;

test("a font file is recognised by its first bytes, and anything else or too big is refused", () => {
  for (const [magic, mime] of [[[0, 1, 0, 0], "font/ttf"], [[0x4f, 0x54, 0x54, 0x4f], "font/otf"], [[0x77, 0x4f, 0x46, 0x32], "font/woff2"], [[0x77, 0x4f, 0x46, 0x46], "font/woff"]] as const) {
    const r = checkIconFont(Uint8Array.from([...magic, 1, 2, 3]));
    assert.ok(!("error" in r) && r.mime === mime && r.base64.length > 0, mime);
  }
  assert.match((checkIconFont(Uint8Array.from([1, 2, 3, 4])) as { error: string }).error, /\.ttf, \.otf, \.woff or \.woff2/);
  assert.match((checkIconFont(new Uint8Array(7 * 1024 * 1024)) as { error: string }).error, /the most is 6 MB/);
});

test("the font is declared right after the theme's header line, with its bytes as a data: URL", () => {
  const css = embedIconFont("/* head */\n:root { --a: 1; }", "Icons X", { mime: "font/ttf", format: "truetype", base64: "QUJD" });
  assert.deepEqual(css.split("\n").map((l) => l.slice(0, 21)), ["/* head */", '@font-face { font-fam', ":root { --a: 1; }"]);
  assert.match(css, /font-family: "Icons X"; .*src: url\(data:font\/ttf;base64,QUJD\) format\("truetype"\); \}/);
});

test("a native build with a font embeds it in the theme, and one without is the web theme as it was", () => {
  const font = checkIconFont(TTF) as { mime: string; format: string; base64: string };
  const withFont = gen({ iconFont: font }).get("theme/theme.css")!;
  assert.match(withFont, /@font-face \{ font-family: "Material Symbols Outlined"; .*base64,AAEAAAkJCQk=/);
  const plain = gen({}).get("theme/theme.css")!;
  assert.ok(!plain.includes("@font-face"));
  assert.equal(plain, generate(example("pantry"), { target: "one", iconFontFamily: "Material Symbols Outlined", pageSize: 2 }).files.get("theme/theme.css") ?? plain);
  assert.throws(() => gen({ iconFont: font }, null), /--icon-font-file needs --icon-font-family/);
});

test("the Android icon is used on Android only; every other platform draws the font", () => {
  const icon = gen({}).get("ui/Icon.tsx")!;
  assert.match(icon, /process\.env\.ONE_PLATFORM === "android" \? IconAndroid : IconWeb/);
  assert.ok(!icon.includes('=== "web"'));
});

test("--icon-font-file: needs --native, a family, a readable font file", () => {
  const ttf = file("a.ttf", TTF);
  const fails = (a: string[], re: RegExp) => assert.throws(() => nativeExtra(f(...a), example("pantry")), (e: Error) => e instanceof UsageError && re.test(e.message), a.join(" "));
  fails(["--icon-font-file", ttf], /--native android/);
  fails(["--native", "android", "--icon-font-file", ttf], /needs --icon-font-family/);
  fails(["--native", "android", "--icon-font-family", "X", "--icon-font-file", join(dir, "missing.ttf")], /cannot read the icon font/);
  fails(["--native", "android", "--icon-font-family", "X", "--icon-font-file", file("b.txt", Uint8Array.from([104, 105, 1, 2]))], /must be a \.ttf/);
  const ok = nativeExtra(f("--native", "android", "--icon-font-family", "X", "--icon-font-file", ttf), example("pantry")).native!;
  assert.equal(ok.iconFont?.mime, "font/ttf");
});
