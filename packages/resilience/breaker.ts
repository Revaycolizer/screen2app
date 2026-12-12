// Circuit breaker: closed -> open at the failure threshold -> half-open after the reset
// timeout -> closed on a successful probe, or open again on a failed one. One probe at a time.
import type { Clock } from "./clock.ts";

export type BreakerState = "closed" | "open" | "half-open";

export type BreakerOptions = {
  /** consecutive failures that open the circuit */
  failureThreshold: number;
  /** how long the circuit stays open before a probe is allowed */
  resetTimeoutMs: number;
};

export const defaultBreaker: BreakerOptions = { failureThreshold: 5, resetTimeoutMs: 10_000 };

export class BreakerOpenError extends Error {
  retryInMs: number;
  constructor(retryInMs: number) {
    super("circuit open");
    this.name = "BreakerOpenError";
    this.retryInMs = retryInMs;
  }
}

export type Breaker = {
  state(): BreakerState;
  /** called with the new state on every transition; returns an unsubscribe function */
  subscribe(listener: (s: BreakerState) => void): () => void;
  /** runs `task` unless the circuit is open; `isFailure` decides what counts against it */
  run<T>(task: () => Promise<T>, isFailure: (error: unknown | null, value?: T) => boolean): Promise<T>;
};

export function createBreaker(options: BreakerOptions, clock: Clock): Breaker {
  let current: BreakerState = "closed";
  let failures = 0;
  let openedAt = 0;
  let probing = false;
  const listeners = new Set<(s: BreakerState) => void>();
  const move = (next: BreakerState) => {
    if (next === current) return;
    current = next;
    for (const l of [...listeners]) l(next);
  };
  const state = (): BreakerState => {
    if (current === "open" && clock.now() - openedAt >= options.resetTimeoutMs) move("half-open");
    return current;
  };
  const fail = () => {
    failures += 1;
    if (current === "half-open" || failures >= options.failureThreshold) {
      openedAt = clock.now();
      move("open");
    }
  };
  const succeed = () => {
    failures = 0;
    move("closed");
  };
  return {
    state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    async run(task, isFailure) {
      const s = state();
      if (s === "open") throw new BreakerOpenError(openedAt + options.resetTimeoutMs - clock.now());
      if (s === "half-open" && probing) throw new BreakerOpenError(0);
      const probe = s === "half-open";
      if (probe) probing = true;
      try {
        const value = await task();
        if (isFailure(null, value)) fail();
        else succeed();
        return value;
      } catch (error) {
        if (isFailure(error)) fail();
        else if (probe) succeed();
        throw error;
      } finally {
        if (probe) probing = false;
      }
    },
  };
}
