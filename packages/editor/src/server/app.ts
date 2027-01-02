import { basename, dirname, resolve } from "node:path";
import { aiRoute } from "./ai-routes.ts";
import { defaultDir } from "./ai-store.ts";
import { exportDesign, type ExportOptions } from "./export.ts";
import { isDesign, readDesign, componentFiles, writeDesign } from "./files.ts";
import { guard } from "./guard.ts";
import { body, json, problems, send } from "./http.ts";
import { page } from "./page.ts";
import { createProject, listDesigns, projectPath } from "./projects.ts";

export type Assets = { js: string; css: string };
export type Fonts = { fontCss?: string; iconFontCss?: string; iconFontFamily?: string };
export type Config = { file: string; assets: Assets; fonts?: Fonts; aiDir?: string };

/** the whole editor API as one `(Request) => Response`: served by node:http, called directly by the tests */
export function createHandler(cfg: Config) {
  let file = cfg.file; // the design being edited: a project switch changes it, always to a file in `root`
  const root = dirname(resolve(cfg.file));
  const aiDir = cfg.aiDir ?? defaultDir();
  return async (req: Request): Promise<Response> => {
    const denied = guard(req);
    if (denied) return denied;
    const { pathname } = new URL(req.url);
    try {
      if (pathname.startsWith("/api/ai/")) {
        const r = await aiRoute(aiDir, req, pathname);
        if (r) return r;
      }
      if (req.method === "GET") {
        if (pathname === "/") return send(page(basename(file)), "text/html");
        if (pathname === "/client.js") return send(cfg.assets.js, "text/javascript");
        if (pathname === "/client.css") return send(cfg.assets.css, "text/css");
        if (pathname === "/api/design") {
          const r = readDesign(file);
          return json({ file: basename(file), fonts: cfg.fonts ?? {}, componentFiles: componentFiles(file), ...r }, r.design ? 200 : 422);
        }
      }
      if (req.method === "GET" && pathname === "/api/designs") return json({ files: listDesigns(root), current: basename(file) });
      if (req.method === "POST" && (pathname === "/api/designs" || pathname === "/api/designs/open")) {
        const b = await body(req);
        const next = pathname === "/api/designs" ? createProject(root, b.title) : projectPath(root, b.name);
        if (!next) return json({ error: "no such design in this folder" }, 404);
        file = next;
        return json({ file: basename(file), fonts: cfg.fonts ?? {}, componentFiles: componentFiles(file), ...readDesign(file) });
      }
      if (req.method === "PUT" && pathname === "/api/design") {
        const { design } = await body(req);
        if (!isDesign(design)) return json({ error: "not a screen2app design" }, 400);
        writeDesign(file, design);
        return json({ saved: true, componentFiles: componentFiles(file) });
      }
      if (req.method === "POST" && pathname === "/api/export") {
        const b = await body(req);
        const design = b.design ?? readDesign(file).design;
        return json(exportDesign(design, root, b.options as ExportOptions, file));
      }
      return send("not found", "text/plain", 404);
    } catch (e) {
      return json({ problems: problems(e) }, 422);
    }
  };
}
