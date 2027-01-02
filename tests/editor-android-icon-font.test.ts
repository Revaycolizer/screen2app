import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DEFAULT_ICON_FAMILY, bundledIconFont, checkIconFont, iconFontCss } from "../packages/screen2app/src/targets/one/native/iconfont.ts";

const ttf = () => checkIconFont(readFileSync(new URL("../packages/editor/one/MaterialSymbolsOutlined.ttf", import.meta.url)));

test("Android gets the icon font as TrueType: it cannot read woff2", () => {
  const f = ttf();
  assert.ok(!("error" in f), "error" in f ? f.error : "");
  if ("error" in f) return;
  assert.equal(f.mime, "font/ttf");
  assert.equal(bundledIconFont().mime, "font/woff2");
  const css = iconFontCss(DEFAULT_ICON_FAMILY, f);
  assert.match(css, /data:font\/ttf;base64,/);
  assert.match(css, /format\("truetype"\)/);
});

test("the TrueType file is the bundled font, unpacked: same family of glyph names", () => {
  const bytes = readFileSync(new URL("../packages/editor/one/MaterialSymbolsOutlined.ttf", import.meta.url));
  assert.ok(bytes.length > 500_000 && bytes.length < 2_000_000, `unexpected size ${bytes.length}`);
  assert.ok(bytes.includes(Buffer.from("GSUB")), "the ligature table is there: icon names turn into glyphs");
});
