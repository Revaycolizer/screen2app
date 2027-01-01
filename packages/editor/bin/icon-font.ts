#!/usr/bin/env bun
// Writes one/icon-font.css: the icon font the generator ships, embedded as a data: URL (a window loads no remote font).
// Run it before building the Linux or Android editor: bun packages/editor/bin/icon-font.ts
import { writeFileSync } from "node:fs";
import { DEFAULT_ICON_FAMILY, bundledIconFont, iconFontCss } from "../../screen2app/src/targets/one/native/iconfont.ts";

writeFileSync(new URL("../one/icon-font.css", import.meta.url), iconFontCss(DEFAULT_ICON_FAMILY, bundledIconFont()) + "\n");
console.log("wrote packages/editor/one/icon-font.css");
