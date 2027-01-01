// What the server sends back (used by routes/_middleware.ts and routes/api/_middleware.ts): plain functions, no framework.

/** sent on every answer */
export const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

export const CORS_METHODS = "GET, POST, OPTIONS";
export const CORS_HEADERS = "Content-Type, Idempotency-Key";

/** the CORS headers to answer `origin` with. `allowed` is a list of sites, or ["*"] for any. The answer names the site only when it is allowed;
 * `Vary: Origin` is always there when the answer depends on the origin, so a cache never hands one site another's answer. */
export function corsHeaders(origin: string | null, allowed: readonly string[]): Record<string, string> {
  const any = allowed.includes("*");
  const vary: Record<string, string> = any ? {} : { Vary: "Origin" };
  if (origin === null || !(any || allowed.includes(origin))) return vary;
  return { ...vary, "Access-Control-Allow-Origin": any ? "*" : origin, "Access-Control-Allow-Methods": CORS_METHODS, "Access-Control-Allow-Headers": CORS_HEADERS, "Access-Control-Max-Age": "600" };
}

/** the status for a preflight (OPTIONS): 204 for an allowed site, 403 for any other */
export const preflightStatus = (origin: string | null, allowed: readonly string[]): number => ("Access-Control-Allow-Origin" in corsHeaders(origin, allowed) ? 204 : 403);
