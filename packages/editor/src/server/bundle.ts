import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Assets } from "./app.ts";
import { webSuffix } from "./webSuffix.ts";

const client = new URL("../client/", import.meta.url).pathname;

/** the browser code and styles, built in memory at start-up: nothing is written to disk and nothing is fetched */
export async function buildAssets(): Promise<Assets> {
  if (typeof Bun === "undefined") throw new Error("the editor bundles its browser code with Bun: start it with `bun run editor`");
  const r = await Bun.build({ entrypoints: [join(client, "main.tsx")], target: "browser", minify: true, plugins: [webSuffix], define: { "process.env.NODE_ENV": '"production"' } });
  if (!r.success) throw new Error("could not bundle the editor:\n" + r.logs.join("\n"));
  const styles = join(client, "styles");
  const css = readdirSync(styles).sort().map((f) => readFileSync(join(styles, f), "utf8")).join("\n");
  return { js: await r.outputs[0].text(), css };
}
