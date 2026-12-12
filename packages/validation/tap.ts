// A fetch wrapper that remembers the field errors of a 422, because resilience's HttpError drops the body.
import { PROBLEM_TYPE, parseProblem } from "./problem.ts";
import type { Errors } from "./types.ts";

const MAX_KEYS = 20;
type Fetch = (url: string, init: RequestInit) => Promise<Response>;

export function createProblemTap(inner: Fetch = (u, i) => fetch(u, i)) {
  const store = new Map<string, Errors>();
  const tapped: Fetch = async (url, init) => {
    const res = await inner(url, init);
    const key = new Headers(init?.headers).get("idempotency-key");
    if (res.status === 422 && key && (res.headers.get("content-type") ?? "").includes(PROBLEM_TYPE)) {
      const errors = parseProblem(await res.clone().json().catch(() => null));
      if (errors) {
        store.delete(key);
        store.set(key, errors);
        if (store.size > MAX_KEYS) store.delete(store.keys().next().value!);
      }
    }
    return res;
  };
  return {
    fetch: tapped,
    /** returns and removes the errors stored for an Idempotency-Key */
    take(key: string): Errors | null {
      const e = store.get(key) ?? null;
      store.delete(key);
      return e;
    },
  };
}
