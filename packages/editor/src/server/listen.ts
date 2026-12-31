import { createServer, type Server } from "node:http";

/** serve a `(Request) => Response` handler with node:http; the same code runs on Node and Bun.
 *  Binds 127.0.0.1 only: the editor reads and writes files, so it is never reachable from the network. */
export function listen(handler: (req: Request) => Promise<Response>, port = 0): Promise<{ server: Server; url: string }> {
  const server = createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const url = `http://${req.headers.host ?? "127.0.0.1"}${req.url ?? "/"}`;
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) if (v !== undefined) headers.set(k, Array.isArray(v) ? v.join(", ") : v);
    const gone = new AbortController(); // the browser went away (Stop, or closed the tab): stop the provider call too
    res.on("close", () => gone.abort());
    const r = await handler(new Request(url, { method: req.method, headers, signal: gone.signal, body: req.method === "GET" || req.method === "HEAD" ? undefined : body }));
    res.writeHead(r.status, Object.fromEntries(r.headers));
    res.end(Buffer.from(await r.arrayBuffer()));
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => {
      const a = server.address();
      resolve({ server, url: `http://127.0.0.1:${typeof a === "object" && a ? a.port : port}/` });
    });
  });
}
