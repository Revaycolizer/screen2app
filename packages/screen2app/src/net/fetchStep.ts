// A generic fetch as a resilient step (no real caller yet: the generator fetches nothing, R3-A2).
// 429/5xx and network errors are retried (Retry-After honoured); other statuses fail fast.
import { retryAfterMs, retryableStatus } from "../../../resilience/errors.ts";
import { createLimiter } from "../../../resilience/limiter.ts";
import type { Breaker } from "../../../resilience/breaker.ts";
import type { Clock } from "../../../resilience/clock.ts";
import { runStep, type StepOptions } from "./step.ts";

export type FetchStepOptions = {
  breaker: Breaker; clock: Clock; fetch?: (url: string, init: RequestInit) => Promise<Response>;
  attempts?: number; timeoutMs?: number; baseDelayMs?: number; maxDelayMs?: number; random?: () => number;
  signal?: AbortSignal; onRetry?: StepOptions["onRetry"];
  /** spacing between requests: tokens per second (burst 1); default 5/s with a burst of 5 */
  perSecond?: number; burst?: number;
};

/** returns `get(url)` for several requests sharing one limiter and one breaker */
export function createFetchStep(o: FetchStepOptions) {
  const limiter = createLimiter({ capacity: o.burst ?? 5, refillPerSecond: o.perSecond ?? 5, maxWaitMs: 60_000 }, o.clock);
  const doFetch = o.fetch ?? ((u: string, i: RequestInit) => fetch(u, i));
  return (url: string): Promise<Response> => runStep<Response>(`fetch ${url}`, async (signal) => {
    let res: Response;
    try { res = await doFetch(url, { signal }); } catch (e) {
      if (signal.aborted) throw e;
      return { kind: "transient", code: "ENETWORK", cause: `network error: ${(e as Error).message}`, hint: "check your network or use --offline" };
    }
    if (res.ok) return { value: res };
    const cause = `HTTP ${res.status} from ${url}`;
    if (retryableStatus(res.status)) return { kind: "transient", code: `E${res.status}`, cause, hint: "the server is busy: run again later", waitMs: retryAfterMs(res.headers.get("retry-after"), o.clock.now()) };
    return { kind: "permanent", code: `E${res.status}`, cause, hint: "check the URL" };
  }, {
    attempts: o.attempts ?? 5, baseDelayMs: o.baseDelayMs ?? 1000, maxDelayMs: o.maxDelayMs ?? 30_000, timeoutMs: o.timeoutMs ?? 15_000,
    breaker: o.breaker, limiter, clock: o.clock, random: o.random, signal: o.signal, onRetry: o.onRetry,
  });
}
