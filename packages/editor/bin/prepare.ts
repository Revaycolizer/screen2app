#!/usr/bin/env bun
// Before building the editor as a Linux or Android app: writes the two generated files it needs (neither is committed).
//   one/icon-font.css: the icon font as a data: URL (a window loads no remote font)
//   the generator's own files, embedded, so the window can export a project by itself
import { readFileSync, writeFileSync } from "node:fs";
import { embedAssets } from "../../screen2app/src/assets/embed.ts";
import { DEFAULT_ICON_FAMILY, bundledIconFont, checkIconFont, iconFontCss } from "../../screen2app/src/targets/one/native/iconfont.ts";

writeFileSync(new URL("../one/icon-font.css", import.meta.url), iconFontCss(DEFAULT_ICON_FAMILY, bundledIconFont()) + "\n");
// Android cannot read woff2 and Windows draws it as words, so those two windows get the same font as TrueType (one/MaterialSymbolsOutlined.ttf is the bundled woff2 unpacked)
const ttf = checkIconFont(readFileSync(new URL("../one/MaterialSymbolsOutlined.ttf", import.meta.url)));
if ("error" in ttf) throw new Error(ttf.error);
writeFileSync(new URL("../one/icon-font-ttf.css", import.meta.url), iconFontCss(DEFAULT_ICON_FAMILY, ttf) + "\n");
const e = embedAssets();
console.log(`wrote one/icon-font.css and the generator's files (${e.text} text, ${e.binary} binary, ${Math.round(e.bytes / 1024)} KB)`);
