// A local tool must not be driven by a web page the user happens to have open: check Host (DNS rebinding)
// and Origin (cross-site writes) on every request.
const LOCAL = /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/;

export function guard(req: Request): Response | null {
  const host = req.headers.get("host") ?? new URL(req.url).host;
  if (!LOCAL.test(host)) return new Response("forbidden host", { status: 403 });
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== host) return new Response("forbidden origin", { status: 403 });
  if (req.method !== "GET" && !(req.headers.get("content-type") ?? "").startsWith("application/json")) {
    return new Response("json only", { status: 415 });
  }
  return null;
}
