// React hook over the framework-free pager. Pass a `fetchPage` that goes through your network
// client (in generated apps: resilience/client.ts). State lives in pager.ts; this file only binds it.
import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { createPager } from "./pager.ts";
import type { FetchPage, PagedState } from "./types.ts";

export type UsePagedOptions<T> = {
  fetchPage: FetchPage<T>;
  limit: number;
  key: (item: T) => string;
  /** changing the query resets the list and loads the first page again */
  query?: string;
  /** keep loading pages until at least this many items are shown (fills the drawn area) */
  fill?: number;
};

export type Paged<T> = PagedState<T> & {
  loadMore: () => Promise<void>;
  retry: () => Promise<void>;
};

export function usePaged<T>(options: UsePagedOptions<T>): Paged<T> {
  const latest = useRef(options);
  latest.current = options;
  const pager = useMemo(
    () => createPager<T>({
      fetchPage: (request) => latest.current.fetchPage(request),
      limit: options.limit,
      key: (item) => latest.current.key(item),
      query: options.query ?? "",
    }),
    [options.limit],
  );
  const state = useSyncExternalStore(pager.subscribe, pager.getState, pager.getState);
  const query = options.query ?? "";

  useEffect(() => {
    if (pager.getState().query !== query || pager.getState().pages === 0) {
      pager.reset(query);
      void pager.loadMore();
    }
  }, [pager, query]);

  const fill = options.fill ?? 0;
  useEffect(() => {
    if (state.status === "idle" && state.pages > 0 && state.items.length < fill) void pager.loadMore();
  }, [pager, state.status, state.pages, state.items.length, fill]);

  return { ...state, loadMore: pager.loadMore, retry: pager.retry };
}
