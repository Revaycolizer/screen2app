// A REAL node:http server on 127.0.0.1:0 with scripted replies per path; counts requests. Close it in after().
import { createServer, type IncomingHttpHeaders } from "node:http";
import type { AddressInfo } from "node:net";
import { PROBLEM_TYPE, problemBody } from "../../packages/validation/problem.ts";

export type Scripted = { status: number; body?: unknown; type?: string };
/** a 422 reply with per-field errors */
export const invalid = (errors: Record<string, string>): Scripted => ({ status: 422, body: problemBody(errors), type: PROBLEM_TYPE });

export async function startProblemServer(routes: Record<string, Scripted[]>) {
  const seen: { path: string; method: string; headers: IncomingHttpHeaders }[] = [];
  const server = createServer((req, res) => {
    seen.push({ path: req.url ?? "", method: req.method ?? "", headers: req.headers });
    const script = routes[req.url ?? ""] ?? [{ status: 404 }];
    const r = script.length > 1 ? script.shift()! : script[0];
    res.writeHead(r.status, { "content-type": r.type ?? "application/json" });
    res.end(JSON.stringify(r.body ?? { ok: r.status < 400 }));
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    seen,
    count: (path: string) => seen.filter((s) => s.path === path).length,
    close: () => new Promise<void>((ok) => { server.close(() => ok()); server.closeAllConnections(); }),
  };
}
