// What the app's server sends: security headers on every page and API answer, and which other websites may call the API.
// Neutral data: no target code here. Only `one serve` runs it; a static build and the device do not.
export type ServerBlock = { securityHeaders?: true; cors?: string[] };
export const MAX_ORIGINS = 10;
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** what is wrong with one origin such as `https://app.example.com` (a scheme and a host, no path), or null; `*` is any website */
export function originProblem(o: unknown): string | null {
  if (o === "*") return null;
  if (typeof o !== "string") return "must be text";
  let u: URL;
  try { u = new URL(o); } catch { return `"${o}" is not a web address like https://app.example.com`; }
  if (u.protocol !== "https:" && u.protocol !== "http:") return `"${o}" must start with https:// or http://`;
  return u.origin === o ? null : `"${o}" must be just the site, like ${u.origin} (no path, no final /)`;
}

export function serverProblems(raw: unknown): string[] {
  if (raw === undefined) return [];
  if (!isObj(raw)) return ["server: must be an object"];
  const out: string[] = [];
  if (raw.securityHeaders !== undefined && raw.securityHeaders !== true) out.push("server.securityHeaders: must be true or left out");
  if (raw.cors === undefined) return out;
  const c = raw.cors;
  if (!Array.isArray(c) || c.length === 0 || c.length > MAX_ORIGINS) return [...out, `server.cors: a list of 1 to ${MAX_ORIGINS} websites`];
  c.forEach((o, i) => { const p = originProblem(o); if (p) out.push(`server.cors[${i}]: ${p}`); });
  if (new Set(c).size !== c.length) out.push("server.cors: a website is listed twice");
  if (c.includes("*") && c.length > 1) out.push('server.cors: "*" (any website) stands alone');
  return out;
}

/** the block as the model holds it; `null` when it asks for nothing */
export function serverOf(raw: unknown): ServerBlock | null {
  if (!isObj(raw)) return null;
  const b: ServerBlock = { ...(raw.securityHeaders === true ? { securityHeaders: true as const } : {}), ...(Array.isArray(raw.cors) ? { cors: raw.cors.map(String) } : {}) };
  return b.securityHeaders || b.cors ? b : null;
}
