// Retry with exponential backoff: equal jitter, capped delay, max attempts.
// What is retryable is decided by the caller's `judge`, so the same loop serves any transport.
import type { Clock } from "./clock.ts";

export type RetryOptions = {
  /** total attempts including the first (>= 1) */
  attempts: number;
  /** delay before the first retry, before jitter */
  baseDelayMs: number;
  /** upper bound for the backoff delay */
  maxDelayMs: number;
  /** a server-requested wait (Retry-After) longer than this gives up instead of waiting */
  maxRetryAfterMs: number;
  /** [0, 1) source for jitter; inject a constant in tests */
  random: () => number;
};

export const defaultRetry: RetryOptions = {
  attempts: 3,
  baseDelayMs: 200,
  maxDelayMs: 5_000,
  maxRetryAfterMs: 30_000,
  random: Math.random,
};

export type Outcome<T> = { ok: true; value: T } | { ok: false; error: unknown };
/** retry: try again; waitMs: the least the server asked us to wait (Retry-After) */
export type Verdict = { retry: boolean; waitMs?: number };

/** the delay before retry number `n` (0-based): half fixed, half jittered, never above the cap */
export function backoffDelay(n: number, o: Pick<RetryOptions, "baseDelayMs" | "maxDelayMs" | "random">): number {
  const exp = Math.min(o.maxDelayMs, o.baseDelayMs * 2 ** n);
  return Math.round(exp / 2 + (exp / 2) * o.random());
}

export type RetryHooks = { onRetry?: (attempt: number, delayMs: number) => void; signal?: AbortSignal };

export async function withRetry<T>(
  task: (attempt: number) => Promise<T>,
  judge: (outcome: Outcome<T>) => Verdict,
  options: RetryOptions,
  clock: Clock,
  hooks: RetryHooks = {},
): Promise<T> {
  const attempts = Math.max(1, Math.floor(options.attempts));
  for (let attempt = 0; ; attempt++) {
    let outcome: Outcome<T>;
    try {
      outcome = { ok: true, value: await task(attempt) };
    } catch (error) {
      outcome = { ok: false, error };
    }
    const verdict = judge(outcome);
    const last = attempt + 1 >= attempts || hooks.signal?.aborted;
    const tooLong = (verdict.waitMs ?? 0) > options.maxRetryAfterMs;
    if (!verdict.retry || last || tooLong) {
      if (outcome.ok) return outcome.value;
      throw outcome.error;
    }
    const delay = Math.max(backoffDelay(attempt, options), verdict.waitMs ?? 0);
    hooks.onRetry?.(attempt + 1, delay);
    await clock.sleep(delay, hooks.signal);
  }
}
