#!/usr/bin/env bun
// screen2app editor: open a design.json in the browser, edit it drawn with the app's own UI kit, export the One app.
//   bun run editor [design.json] [--port N] [--font-css URL] [--icon-font-css URL] [--icon-font-family NAME]
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { createHandler } from "../src/server/app.ts";
import { buildAssets } from "../src/server/bundle.ts";
import { listen } from "../src/server/listen.ts";

const USAGE = "usage: bun run editor [design.json] [--port N] [--font-css URL] [--icon-font-css URL] [--icon-font-family NAME]";
const VALUE = new Set(["port", "font-css", "icon-font-css", "icon-font-family"]);

const rest: string[] = [];
const flags: Record<string, string> = {};
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (a === "-h" || a === "--help") (console.log(USAGE), process.exit(0));
  if (!a.startsWith("--")) rest.push(a);
  else if (VALUE.has(a.slice(2)) && process.argv[i + 1] !== undefined) flags[a.slice(2)] = process.argv[++i];
  else (console.error(`${USAGE}\nunknown or incomplete flag: ${a}`), process.exit(1));
}

const file = resolve(rest[0] ?? "design.json");
if (!existsSync(file)) (console.error(`no such file: ${file}\n${USAGE}`), process.exit(1));
const port = flags.port ? Number(flags.port) : 0;
if (!Number.isInteger(port) || port < 0 || port > 65535) (console.error(`bad --port\n${USAGE}`), process.exit(1));

const fonts = { fontCss: flags["font-css"], iconFontCss: flags["icon-font-css"], iconFontFamily: flags["icon-font-family"] };
const { url } = await listen(createHandler({ file, assets: await buildAssets(), fonts }), port);
console.log(`screen2app editor: ${url}\nediting ${file}\nCtrl+C to stop`);
