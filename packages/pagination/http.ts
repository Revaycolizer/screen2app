// Adapts any JSON GET function (e.g. resilience/client.ts `getJson`) to a cursor `FetchPage`.
import type { FetchPage, Page } from "./types.ts";

export type GetJson = <R>(path: string, query: Record<string, string | number | null | undefined>) => Promise<R>;

/** `extra` adds fixed query parameters (e.g. a test fault token) to every page request */
export function httpFetchPage<T>(getJson: GetJson, path: string, extra: Record<string, string> = {}): FetchPage<T> {
  return ({ limit, cursor, query }) =>
    getJson<Page<T>>(path, { ...extra, limit, cursor, q: query || null });
}
