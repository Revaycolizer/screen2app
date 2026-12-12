// Cursor pagination contract. The cursor is opaque to the client.

/** one page: `nextCursor` is null on the last page */
export type Page<T> = { items: T[]; nextCursor: string | null };

/** what the client asks for: a page size and the cursor it got last (null for the first page) */
export type PageRequest = { limit: number; cursor: string | null; query: string };

/** loads one page; wire it to any transport (e.g. resilience/client.ts `getJson`) */
export type FetchPage<T> = (request: PageRequest) => Promise<Page<T>>;

/** idle: ready for more; loading: a page is in flight; error: the last page failed (retry
 *  re-sends the same cursor); done: the last page arrived */
export type PagedStatus = "idle" | "loading" | "error" | "done";

export type PagedState<T> = {
  items: T[];
  /** the cursor the next request will send */
  cursor: string | null;
  status: PagedStatus;
  error: unknown;
  hasMore: boolean;
  query: string;
  /** pages loaded since the last reset */
  pages: number;
};

export type PagerOptions<T> = {
  fetchPage: FetchPage<T>;
  /** page size sent as `limit` */
  limit: number;
  /** stable identity of an item, used to drop duplicates */
  key: (item: T) => string;
  query?: string;
};
