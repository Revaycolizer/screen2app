// The one network entry point: breaker -> retry -> (limiter -> timeout -> fetch) per attempt.
// Retries network errors, timeouts, 429 and 5xx only; honors Retry-After; non-GET calls carry
// one Idempotency-Key for all their attempts so a retried write is applied once.
import { realClock, type Clock } from "./clock.ts";
import { createBreaker, defaultBreaker, type BreakerOptions, type BreakerState } from "./breaker.ts";
import { createLimiter, defaultLimiter, type LimiterOptions } from "./limiter.ts";
import { HttpError, TimeoutError, retryAfterMs, retryableStatus, transient } from "./errors.ts";

export { HttpError, TimeoutError, RateLimitError } from "./errors.ts";
import { defaultRetry, withRetry, type Outcome, type RetryOptions } from "./retry.ts";

export type ClientOptions = {
  baseUrl?: string;
  fetch?: (url: string, init: RequestInit) => Promise<Response>;
  clock?: Clock;
  timeoutMs?: number;
  retry?: Partial<RetryOptions>;
  breaker?: Partial<BreakerOptions>;
  limiter?: Partial<LimiterOptions>;
  idempotencyKey?: () => string;
};

let keySeq = 0;
const defaultKey = () => `${Date.now().toString(36)}-${(keySeq++).toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export function createClient(options: ClientOptions = {}) {
  const clock = options.clock ?? realClock;
  const doFetch = options.fetch ?? ((url: string, init: RequestInit) => fetch(url, init));
  const retry = { ...defaultRetry, ...options.retry };
  const breaker = createBreaker({ ...defaultBreaker, ...options.breaker }, clock);
  const limiter = createLimiter({ ...defaultLimiter, ...options.limiter }, clock);
  const timeoutMs = options.timeoutMs ?? 10_000;

  async function attempt(url: string, init: RequestInit): Promise<Response> {
    await limiter.acquire();
    const abort = new AbortController();
    const timer = new AbortController();
    const timeout = clock.sleep(timeoutMs, timer.signal).then(() => {
      if (timer.signal.aborted) return new Promise<never>(() => {});
      abort.abort();
      throw new TimeoutError();
    });
    try {
      const res = await Promise.race([doFetch(url, { ...init, signal: abort.signal }), timeout]);
      if (res.status === 429) {
        const wait = retryAfterMs(res.headers.get("retry-after"), clock.now());
        // clamp: a server must not be able to lock this client out for longer than maxRetryAfterMs
        if (wait !== undefined) limiter.pauseUntil(clock.now() + Math.min(wait, retry.maxRetryAfterMs));
      }
      return res;
    } finally {
      timer.abort();
    }
  }

  const judge = (o: Outcome<Response>) => {
    if (!o.ok) return { retry: transient(o.error) };
    if (!retryableStatus(o.value.status)) return { retry: false };
    return { retry: true, waitMs: retryAfterMs(o.value.headers.get("retry-after"), clock.now()) };
  };
  // 429 and 4xx say the service is up; only network errors, timeouts and 5xx count against it
  const isFailure = (error: unknown, res?: Response) => (error ? transient(error) : (res?.status ?? 0) >= 500);

  async function request(path: string, init: RequestInit = {}): Promise<Response> {
    const method = (init.method ?? "GET").toUpperCase();
    const headers = new Headers(init.headers);
    if (method !== "GET" && !headers.has("idempotency-key")) headers.set("idempotency-key", (options.idempotencyKey ?? defaultKey)());
    const url = (options.baseUrl ?? "") + path;
    const res = await breaker.run(() => withRetry(() => attempt(url, { ...init, method, headers }), judge, retry, clock), isFailure);
    if (!res.ok) throw new HttpError(res.status);
    return res;
  }

  return {
    request,
    async getJson<T>(path: string, query: Record<string, string | number | null | undefined> = {}): Promise<T> {
      const q = Object.entries(query).filter(([, v]) => v !== null && v !== undefined).map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
      return (await request(q.length ? `${path}?${q.join("&")}` : path)).json() as Promise<T>;
    },
    async postJson<T>(path: string, body: unknown): Promise<T> {
      return (await request(path, { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json" } })).json() as Promise<T>;
    },
    breakerState: (): BreakerState => breaker.state(),
    onBreakerChange: (listener: (s: BreakerState) => void) => breaker.subscribe(listener),
    limiter,
  };
}

export type Client = ReturnType<typeof createClient>;

let shared: Client | null = null;
/** the app-wide client; `configureClient` replaces it (call once at startup or in tests) */
export const getClient = (): Client => (shared ??= createClient());
export const configureClient = (options: ClientOptions): Client => (shared = createClient(options));
