// Token-bucket rate limiter. Over-limit calls wait for a token up to `maxWaitMs`, otherwise
// they are rejected. `pauseUntil` holds every call until a server's Retry-After has passed.
import type { Clock } from "./clock.ts";

export type LimiterOptions = {
  /** bucket size: calls allowed in a burst */
  capacity: number;
  /** tokens added per second */
  refillPerSecond: number;
  /** the longest a call may wait for a token before it is rejected */
  maxWaitMs: number;
};

export const defaultLimiter: LimiterOptions = { capacity: 10, refillPerSecond: 5, maxWaitMs: 2_000 };

export class RateLimitError extends Error {
  waitMs: number;
  constructor(waitMs: number) {
    super("rate limited");
    this.name = "RateLimitError";
    this.waitMs = waitMs;
  }
}

export type Limiter = {
  /** resolves when the call may go; rejects with RateLimitError when the wait is too long */
  acquire(signal?: AbortSignal): Promise<void>;
  /** no call goes before `time` (clock ms), e.g. now + Retry-After */
  pauseUntil(time: number): void;
  /** tokens currently available (negative while calls are queued) */
  tokens(): number;
};

export function createLimiter(options: LimiterOptions, clock: Clock): Limiter {
  let tokens = options.capacity;
  let last = clock.now();
  let pausedUntil = 0;
  const refill = () => {
    const now = clock.now();
    tokens = Math.min(options.capacity, tokens + ((now - last) / 1000) * options.refillPerSecond);
    last = now;
  };
  return {
    async acquire(signal) {
      refill();
      const deficit = 1 - tokens;
      const forToken = deficit > 0 ? (deficit / options.refillPerSecond) * 1000 : 0;
      const wait = Math.max(forToken, pausedUntil - clock.now(), 0);
      if (wait > options.maxWaitMs) throw new RateLimitError(wait);
      tokens -= 1;
      if (wait > 0) await clock.sleep(wait, signal);
    },
    pauseUntil(time) {
      pausedUntil = Math.max(pausedUntil, time);
    },
    tokens() {
      refill();
      return tokens;
    },
  };
}
