// The design's server block: security headers, and which other websites may call the API. Every edit is checked by the generator's own rules.
import { MAX_ORIGINS, serverProblems, type ServerBlock } from "../../../screen2app/src/core/server.ts";
import { clone } from "./find.ts";
import type { Design } from "./types.ts";

export { MAX_ORIGINS };
export const serverOf = (d: Design): ServerBlock => (d.server ?? {}) as ServerBlock;
export const ANY = "*";

function write(d: Design, f: (b: ServerBlock) => ServerBlock): Design {
  const next = clone(d);
  const b = f(clone(serverOf(d)));
  if (b.cors?.length === 0) delete b.cors;   // no websites is no CORS, not a bad list
  const bad = serverProblems(b);
  if (bad.length) throw new Error(bad[0].replace(/^server\.?/, "").replace(/^cors\[(\d+)\]/, (_, i) => `website ${+i + 1}`).replace(/^cors: /, "websites: "));
  const { securityHeaders, cors } = b;
  if (!securityHeaders && !cors?.length) delete next.server;
  else next.server = { ...(securityHeaders ? { securityHeaders: true } : {}), ...(cors?.length ? { cors } : {}) };
  return next;
}

export const setSecurityHeaders = (d: Design, on: boolean): Design => write(d, ({ securityHeaders: _, ...b }) => (on ? { ...b, securityHeaders: true } : b));
export const addOrigin = (d: Design, origin: string): Design => write(d, (b) => ({ ...b, cors: [...(b.cors ?? []), origin.trim()] }));
export const setOrigin = (d: Design, i: number, origin: string): Design => write(d, (b) => ({ ...b, cors: (b.cors ?? []).map((o, k) => (k === i ? origin.trim() : o)) }));
export const removeOrigin = (d: Design, i: number): Design => write(d, (b) => ({ ...b, cors: (b.cors ?? []).filter((_, k) => k !== i) }));
/** any website at all (`*`), or back to a list (empty) */
export const setAnySite = (d: Design, on: boolean): Design => write(d, (b) => ({ ...b, cors: on ? [ANY] : [] }));
