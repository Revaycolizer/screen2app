#!/usr/bin/env bun
// Before building the editor as a Linux, Android or Windows app: writes the two generated files it needs (neither is committed).
//   one/icon-font.css: the icon font as a data: URL (a window loads no remote font). It is TrueType: Android cannot
//   read woff2, and Windows draws it as words.
//   the generator's own files, embedded, so the window can export a project by itself
import { writeFileSync } from "node:fs";
import { embedAssets } from "../../screen2app/src/assets/embed.ts";
import { DEFAULT_ICON_FAMILY, bundledIconFont, iconFontCss } from "../../screen2app/src/targets/one/native/iconfont.ts";

writeFileSync(new URL("../one/icon-font.css", import.meta.url), iconFontCss(DEFAULT_ICON_FAMILY, bundledIconFont()) + "\n");
const e = embedAssets();
console.log(`wrote one/icon-font.css and the generator's files (${e.text} text, ${e.binary} binary, ${Math.round(e.bytes / 1024)} KB)`);
