// In-memory backend that serves cursor pages, for tests and demo apps. Items are ordered by a
// stable key; the cursor encodes the last key served, so items inserted between page requests
// never cause duplicates or gaps (keyset pagination).
import type { Page } from "./types.ts";

const toBase64Url = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromBase64Url = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/"))));

export const encodeCursor = (key: string): string => toBase64Url("k:" + key);
export function decodeCursor(cursor: string): string | null {
  try {
    const raw = fromBase64Url(cursor);
    return raw.startsWith("k:") ? raw.slice(2) : null;
  } catch {
    return null;
  }
}

export type MockBackendOptions<T> = {
  /** the sort key; unique and stable per item */
  key: (item: T) => string;
  /** largest page the server returns, whatever the client asks */
  maxLimit?: number;
  /** keep items whose text matches the query (default: no filtering) */
  match?: (item: T, query: string) => boolean;
};

export type MockResponse = { status: number; body: unknown; headers?: Record<string, string> };

export function createMockBackend<T>(seed: T[], options: MockBackendOptions<T>) {
  const byKey = new Map<string, T>();
  for (const item of seed) byKey.set(options.key(item), item);
  const sorted = () => [...byKey.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([, v]) => v);
  const faults = new Map<string, number>();

  function page(limit: number, cursor: string | null, query = ""): Page<T> {
    const size = Math.max(1, Math.min(Math.floor(limit) || 1, options.maxLimit ?? 100));
    const after = cursor === null ? null : decodeCursor(cursor);
    if (cursor !== null && after === null) throw new Error("bad cursor");
    const all = sorted().filter((item) => !query || !options.match || options.match(item, query));
    const rest = after === null ? all : all.filter((item) => options.key(item) > after);
    const items = rest.slice(0, size);
    const more = rest.length > size;
    return { items, nextCursor: more ? encodeCursor(options.key(items[items.length - 1])) : null };
  }

  return {
    page,
    insert: (item: T) => void byKey.set(options.key(item), item),
    remove: (key: string) => void byKey.delete(key),
    size: () => byKey.size,
    /** answers `?limit=&cursor=&q=` as an HTTP-shaped response. Test seam: `fault=<token>:
     *  <page>:<times>` makes the first `times` requests for page `<page>` (0 = first) answer 503. */
    serve(url: URL): MockResponse {
      const p = url.searchParams;
      const limit = Number(p.get("limit") ?? 20);
      const [token, faultPage, times] = (p.get("fault") ?? "").split(":");
      if (token) {
        const after = p.get("cursor") === null ? null : decodeCursor(p.get("cursor")!);
        const before = after === null ? 0 : sorted().filter((item) => options.key(item) <= after).length;
        const index = Math.ceil(before / Math.max(1, limit));
        const id = `${token}:${faultPage}`;
        const served = faults.get(id) ?? 0;
        if (String(index) === faultPage && served < (Number(times) || 1)) {
          faults.set(id, served + 1);
          return { status: 503, body: { error: "injected fault" } };
        }
      }
      try {
        return { status: 200, body: page(limit, p.get("cursor"), p.get("q") ?? "") };
      } catch {
        return { status: 400, body: { error: "bad cursor" } };
      }
    },
  };
}

export type MockBackend<T> = ReturnType<typeof createMockBackend<T>>;
