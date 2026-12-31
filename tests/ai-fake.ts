import { createServer, type IncomingHttpHeaders } from "node:http";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHandler } from "../packages/editor/src/server/app.ts";

export type Seen = { method: string; path: string; headers: IncomingHttpHeaders; body: any; raw: string };
type Reply = { status?: number; json?: unknown; headers?: Record<string, string> };

/** a stand-in AI provider on this computer: records every request and answers as told */
export async function fake(answer: (r: Seen, n: number) => Reply) {
  const seen: Seen[] = [];
  const server = createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    const raw = Buffer.concat(chunks).toString();
    let body: unknown = null;
    try { body = raw ? JSON.parse(raw) : null; } catch { /* not JSON */ }
    const r: Seen = { method: req.method ?? "", path: req.url ?? "", headers: req.headers, body, raw };
    seen.push(r);
    const a = answer(r, seen.length);
    res.writeHead(a.status ?? 200, { "content-type": "application/json", ...a.headers });
    res.end(JSON.stringify(a.json ?? {}));
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  const port = (server.address() as { port: number }).port;
  return { url: `http://127.0.0.1:${port}/v1`, seen, close: () => new Promise<void>((ok) => server.close(() => ok())) };
}

/** the editor API over a temporary design file and a temporary settings folder */
export function editor(design: unknown) {
  const dir = mkdtempSync(join(tmpdir(), "s2a-ai-"));
  const file = join(dir, "design.json");
  writeFileSync(file, JSON.stringify(design));
  const aiDir = join(dir, "cfg");
  const handle = createHandler({ file, assets: { js: "", css: "" }, aiDir });
  const call = (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) =>
    handle(new Request("http://127.0.0.1:4000" + path, { method, headers: { "content-type": "application/json", ...headers }, body: body === undefined ? undefined : JSON.stringify(body) }));
  return { aiDir, call, settings: (b: object) => call("PUT", "/api/ai/settings", b) };
}

export const chat = (text: string) => ({ json: { choices: [{ message: { content: text } }] } });
