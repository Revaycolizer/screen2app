import { basename, dirname, resolve } from "node:path";
import { exportDesign, type ExportOptions } from "./export.ts";
import { isDesign, readDesign, writeDesign } from "./files.ts";
import { guard } from "./guard.ts";
import { page } from "./page.ts";

export type Assets = { js: string; css: string };
export type Fonts = { fontCss?: string; iconFontCss?: string; iconFontFamily?: string };
export type Config = { file: string; assets: Assets; fonts?: Fonts };

const send = (body: string, type: string, status = 200) => new Response(body, { status, headers: { "content-type": type + "; charset=utf-8", "cache-control": "no-store" } });
const json = (body: unknown, status = 200) => send(JSON.stringify(body), "application/json", status);
const problems = (e: unknown) => String(e instanceof Error ? e.message : e).replace(/^invalid design:\n\s*- /, "").split(/\n\s*- /);
const MAX = 4_000_000;

async function body(req: Request): Promise<Record<string, unknown>> {
  const text = await req.text();
  if (text.length > MAX) throw new Error("request too large");
  const v = JSON.parse(text);
  return v && typeof v === "object" ? v : {};
}

/** the whole editor API as one `(Request) => Response`: served by node:http, called directly by the tests */
export function createHandler(cfg: Config) {
  const root = dirname(resolve(cfg.file));
  return async (req: Request): Promise<Response> => {
    const denied = guard(req);
    if (denied) return denied;
    const { pathname } = new URL(req.url);
    try {
      if (req.method === "GET") {
        if (pathname === "/") return send(page(basename(cfg.file)), "text/html");
        if (pathname === "/client.js") return send(cfg.assets.js, "text/javascript");
        if (pathname === "/client.css") return send(cfg.assets.css, "text/css");
        if (pathname === "/api/design") {
          const r = readDesign(cfg.file);
          return json({ file: basename(cfg.file), fonts: cfg.fonts ?? {}, ...r }, r.design ? 200 : 422);
        }
      }
      if (req.method === "PUT" && pathname === "/api/design") {
        const { design } = await body(req);
        if (!isDesign(design)) return json({ error: "not a screen2app design" }, 400);
        writeDesign(cfg.file, design);
        return json({ saved: true });
      }
      if (req.method === "POST" && pathname === "/api/export") {
        const b = await body(req);
        const design = b.design ?? readDesign(cfg.file).design;
        return json(exportDesign(design, root, b.options as ExportOptions));
      }
      return send("not found", "text/plain", 404);
    } catch (e) {
      return json({ problems: problems(e) }, 422);
    }
  };
}
