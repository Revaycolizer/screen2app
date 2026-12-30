import { cpSync, mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHandler } from "../../packages/editor/src/server/app.ts";

/** a throwaway project folder holding a copy of the Pantry design, plus a `call` that talks to the editor handler */
export function sandbox() {
  const dir = join(mkdtempSync(join(tmpdir(), "editor-")), "proj");
  mkdirSync(dir);
  const file = join(dir, "design.json");
  cpSync(new URL("../../examples/pantry/design.json", import.meta.url), file);
  const h = createHandler({ file, assets: { js: "console.log(1)", css: "body{}" } });
  const call = (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) =>
    h(new Request("http://127.0.0.1:4000" + path, {
      method,
      headers: { host: "127.0.0.1:4000", ...(body ? { "content-type": "application/json" } : {}), ...headers },
      body: body ? JSON.stringify(body) : undefined,
    }));
  return { dir, file, call };
}
