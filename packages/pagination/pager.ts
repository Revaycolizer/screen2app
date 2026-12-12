// Framework-free cursor pager: one request in flight, stops at a null cursor, keeps the cursor
// on failure so a retry asks for the same page, drops stale answers after a reset.
import type { PagedState, PagerOptions } from "./types.ts";

export type Pager<T> = {
  getState(): PagedState<T>;
  subscribe(listener: () => void): () => void;
  /** loads the next page; while one is in flight, returns that same promise */
  loadMore(): Promise<void>;
  /** after an error: asks again for the page that failed */
  retry(): Promise<void>;
  /** clears everything and starts over for a new query (does not load) */
  reset(query?: string): void;
};

export function createPager<T>(options: PagerOptions<T>): Pager<T> {
  const initial = (query: string): PagedState<T> => ({
    items: [], cursor: null, status: "idle", error: null, hasMore: true, query, pages: 0,
  });
  let state = initial(options.query ?? "");
  let generation = 0;
  let inflight: Promise<void> | null = null;
  const listeners = new Set<() => void>();
  const set = (patch: Partial<PagedState<T>>) => {
    state = { ...state, ...patch };
    for (const l of [...listeners]) l();
  };

  const load = (): Promise<void> => {
    if (inflight) return inflight;
    if (!state.hasMore) return Promise.resolve();
    const gen = generation;
    const request = { limit: options.limit, cursor: state.cursor, query: state.query };
    set({ status: "loading", error: null });
    inflight = options.fetchPage(request).then(
      (page) => {
        if (gen !== generation) return;
        const seen = new Set(state.items.map(options.key));
        const fresh = page.items.filter((item) => !seen.has(options.key(item)));
        const hasMore = page.nextCursor !== null;
        set({ items: [...state.items, ...fresh], cursor: page.nextCursor, hasMore, status: hasMore ? "idle" : "done", pages: state.pages + 1 });
      },
      (error) => {
        if (gen !== generation) return;
        set({ status: "error", error });
      },
    ).finally(() => {
      if (gen === generation) inflight = null;
    });
    return inflight;
  };

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    loadMore: () => (state.status === "error" ? Promise.resolve() : load()),
    retry: () => (state.status === "error" ? load() : Promise.resolve()),
    reset(query = state.query) {
      generation += 1;
      inflight = null;
      state = initial(query);
      for (const l of [...listeners]) l();
    },
  };
}
