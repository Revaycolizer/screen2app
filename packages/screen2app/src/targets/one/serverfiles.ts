// The server's middleware (routes/_middleware.ts and routes/api/_middleware.ts) and the policy they use (server/policy.ts).
// One runs a _middleware.ts only on `one serve` (and Workers, Vercel): not in a static build and not on a device.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Model } from "../../core/model.ts";
import { header, lit } from "./jsx.ts";

export const POLICY_PATH = "server/policy.ts";
const policySource = () => readFileSync(fileURLToPath(new URL("./runtime/server/policy.ts", import.meta.url)), "utf8");

/** the app has API routes to call: list endpoints and form endpoints */
export const hasApi = (m: Model): boolean => m.lists.length > 0 || m.screens.some((s) => s.form);
export const wantsCors = (m: Model): boolean => (m.server?.cors?.length ?? 0) > 0;

const security = (m: Model) => [
  header("every page and API answer gets the security headers", m.title),
  'import { createMiddleware, setResponseHeaders } from "one";', 'import { SECURITY_HEADERS } from "../server/policy.ts";', "",
  "export default createMiddleware(async ({ next }) => {",
  "  setResponseHeaders((headers) => { for (const [k, v] of Object.entries(SECURITY_HEADERS)) headers.set(k, v); });",
  "  return await next();", "});",
].join("\n");

const cors = (m: Model) => [
  header("which other websites may call the API; answers their preflight", m.title),
  'import { createMiddleware, setResponseHeaders } from "one";', 'import { corsHeaders, preflightStatus } from "../../server/policy.ts";', "",
  `const ALLOWED = [${m.server!.cors!.map(lit).join(", ")}];`, "",
  "export default createMiddleware(async ({ request, next }) => {",
  '  const origin = request.headers.get("origin");',
  "  setResponseHeaders((headers) => { for (const [k, v] of Object.entries(corsHeaders(origin, ALLOWED))) headers.set(k, v); });",
  '  // a preflight is answered here, so its headers go on that response itself: setResponseHeaders does not reach a response built in a middleware',
  '  if (request.method === "OPTIONS") return new Response(null, { status: preflightStatus(origin, ALLOWED), headers: corsHeaders(origin, ALLOWED) });',
  "  return await next();", "});",
].join("\n");

export function emitServer(m: Model): Map<string, string> {
  const f = new Map<string, string>();
  const sec = !!m.server?.securityHeaders, c = wantsCors(m) && hasApi(m);
  if (!sec && !c) return f;
  f.set(POLICY_PATH, policySource());
  if (sec) f.set("routes/_middleware.ts", security(m));
  if (c) f.set("routes/api/_middleware.ts", cors(m));
  return f;
}

export const serverWarnings = (m: Model): string[] =>
  wantsCors(m) && !hasApi(m) ? ["server.cors: the app has no API routes (no list and no form), so there is nothing for other websites to call; no CORS middleware was written"] : [];
