// The one check for the server URL a native app calls (flag and design field share it).

/** the normalised base URL (no trailing slash), or a message */
export function checkDataUrl(raw: unknown): { url: string } | { error: string } {
  // the value may carry a secret: only a parsed URL's protocol, host and path are ever echoed
  const bad = (why: string, u?: URL) => ({ error: `data URL ${u ? `${u.protocol}//${u.host}${u.pathname} ` : ""}${why}` });
  if (typeof raw !== "string" || raw === "") return bad("must be a non-empty string");
  let u: URL;
  try { u = new URL(raw); } catch { return bad("is not a URL"); } // no echo: unparsable text may still hold a secret
  if (u.protocol !== "http:" && u.protocol !== "https:") return bad("must use http or https", u);
  if (!u.hostname) return bad("needs a host", u);
  if (u.username || u.password) return bad("must not carry credentials", u);
  if (u.search || u.hash || /[?#]/.test(raw)) return bad("must not have a query or a fragment", u);
  return { url: `${u.origin}${u.pathname.replace(/\/+$/, "")}` };
}
