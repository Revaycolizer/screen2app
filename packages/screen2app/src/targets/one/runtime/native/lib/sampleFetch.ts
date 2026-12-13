// A fetch for the app's own sample rows: answers /api/... paths from in-app backends, no network.
// No URL or URLSearchParams: the query is split by hand (the native runtime may lack them).
type Reply = { status: number; body: unknown; headers?: Record<string, string> };
type Url = { searchParams: { get(key: string): string | null } };
type Route = { serve(url: Url, init?: RequestInit): Reply | Promise<Reply> };

const BAD = new Error("bad escape");
const unescape = (s: string) => { try { return decodeURIComponent(s); } catch { throw BAD; } };
const decode = (s: string) => unescape(s.replace(/\+/g, " "));

export function createSampleFetch(routes: Record<string, Route>) {
  return async (url: string, init?: RequestInit): Promise<Response> => {
    const cut = url.indexOf("?");
    const query = new Map<string, string>();
    let path: string;
    try {
      path = unescape(cut < 0 ? url : url.slice(0, cut));
      for (const pair of cut < 0 ? [] : url.slice(cut + 1).split("&")) {
        const eq = pair.indexOf("=");
        if (pair) query.set(decode(eq < 0 ? pair : pair.slice(0, eq)), eq < 0 ? "" : decode(pair.slice(eq + 1)));
      }
    } catch {
      return new Response(JSON.stringify({ error: "bad request" }), { status: 400, headers: { "content-type": "application/json" } });
    }
    const route = Object.prototype.hasOwnProperty.call(routes, path) ? routes[path] : undefined;
    const r: Reply = route ? await route.serve({ searchParams: { get: (k) => query.get(k) ?? null } }, init) : { status: 404, body: { error: "not found" } };
    return new Response(JSON.stringify(r.body), { status: r.status, headers: { "content-type": "application/json", ...r.headers } });
  };
}
