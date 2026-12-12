# @screen2app/pagination

Cursor-based pagination: a framework-free pager, a thin React hook, an HTTP adaptor and an
in-memory mock backend that serves cursor pages. No dependency on the generator or a design.

| file | what it does |
|---|---|
| `types.ts` | `Page { items, nextCursor }`, `PageRequest { limit, cursor, query }`, states |
| `pager.ts` | `createPager`: idle / loading / error / done, one request in flight, stops at a null cursor, keeps the cursor on failure, reset on query change |
| `usePaged.ts` | React hook over the pager (`useSyncExternalStore`); `fill` keeps loading until N items show |
| `http.ts` | `httpFetchPage(getJson, path)` turns any JSON GET (e.g. `resilience/client.ts`) into a `fetchPage` |
| `mockBackend.ts` | keyset mock server: stable order by key, cursor = base64url of the last key, insert-safe, fault injection for tests |

## Usage

```tsx
import { usePaged } from "./packages/pagination/usePaged.ts";
import { httpFetchPage } from "./packages/pagination/http.ts";
import { getClient } from "./packages/resilience/client.ts";

const fetchPage = httpFetchPage<Row>((p, q) => getClient().getJson(p, q), "/api/rows");

export function Rows({ query }: { query: string }) {
  const list = usePaged({ fetchPage, limit: 20, key: (r) => r.id, query });
  return (
    <section aria-busy={list.status === "loading"}>
      {list.items.map((r) => <p key={r.id}>{r.label}</p>)}
      {list.status === "error" && <button onClick={list.retry}>Try again</button>}
      {list.hasMore && list.status === "idle" && <button onClick={list.loadMore}>More</button>}
    </section>
  );
}
```

A server endpoint backed by the mock:

```ts
import { createMockBackend } from "./packages/pagination/mockBackend.ts";
const backend = createMockBackend(rows, { key: (r) => r.seq, maxLimit: 50 });
export const GET = (req: Request) => {
  const r = backend.serve(new URL(req.url));
  return Response.json(r.body, { status: r.status });
};
```

Without React, use the pager directly:

```ts
const pager = createPager({ fetchPage, limit: 20, key: (r) => r.id });
pager.subscribe(() => render(pager.getState()));
await pager.loadMore();
```

## Contract

- Request: `limit` and an opaque `cursor` (absent for the first page), optional `q`.
- Response: `{ items, nextCursor }`; `nextCursor` is `null` on the last page.
- The mock orders by key and serves items after the cursor's key, so rows inserted between
  page requests cause no duplicates and no gaps; the pager also drops repeated keys.

Tests live outside this folder: `tests/pagination-pages.test.ts` (first, next, last, empty,
insert between pages) and `tests/pagination-states.test.ts` (failed page keeps its cursor,
transient errors absorbed by the client, duplicate in-flight calls, reset on query change).
