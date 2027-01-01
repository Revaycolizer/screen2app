// The editor's API (/api/design, /api/export, /api/ai/*) on One's server: the same handler the `bun run editor` server uses.
import { createAPIRoute } from "one";
import { createHandler } from "../../../src/server/app.ts";

const handler = createHandler({
  file: process.env.SCREEN2APP_FILE ?? "design.json",
  assets: { js: "", css: "" },
  fonts: { fontCss: process.env.SCREEN2APP_FONT_CSS, iconFontCss: process.env.SCREEN2APP_ICON_FONT_CSS, iconFontFamily: process.env.SCREEN2APP_ICON_FONT_FAMILY },
});

const run = createAPIRoute((request) => handler(request));
export const GET = run, PUT = run, POST = run, DELETE = run;
