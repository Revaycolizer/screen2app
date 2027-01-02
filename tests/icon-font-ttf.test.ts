import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_ICON_FAMILY, bundledIconFont, iconFontCss } from "../packages/screen2app/src/targets/one/native/iconfont.ts";

test("the bundled icon font is TrueType: Android cannot read woff2 and Windows draws it as words", () => {
  const f = bundledIconFont();
  assert.equal(f.mime, "font/ttf");
  assert.equal(f.format, "truetype");
  assert.ok(f.base64.length > 500_000, "the whole font, not a stub");
  const css = iconFontCss(DEFAULT_ICON_FAMILY, f);
  assert.match(css, /data:font\/ttf;base64,/);
  assert.match(css, /format\("truetype"\)/);
});

test("the font keeps its ligature table: an icon's name turns into its glyph", () => {
  const bytes = Buffer.from(bundledIconFont().base64, "base64");
  assert.equal(bytes.readUInt32BE(0), 0x00010000, "a TrueType header");
  assert.ok(bytes.includes(Buffer.from("GSUB")));
});
