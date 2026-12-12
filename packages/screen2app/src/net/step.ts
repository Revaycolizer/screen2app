// One network step: breaker -> retry (backoff + jitter + cap) -> per attempt (limiter -> timeout -> task).
// Built on packages/resilience (wrapped, never edited). Only transient failures are retried; only a
// step that ran out of attempts counts against the breaker. The "attempt N of M" number is made here.
import { createBreaker, BreakerOpenError, type Breaker } from "../../../resilience/breaker.ts";
import { realClock, type Clock } from "../../../resilience/clock.ts";
import { RateLimitError, type Limiter } from "../../../resilience/limiter.ts";
import { withRetry } from "../../../resilience/retry.ts";
import type { Classification } from "./classify.ts";
import { EXIT } from "./exit.ts";

export class Interrupted extends Error {
  constructor() { super("interrupted"); this.name = "Interrupted"; }
}
export class StepError extends Error {
  declare kind: "permanent" | "exhausted" | "breaker";
  declare code?: string; declare attempts: number; declare hint: string; declare exit: number;
  constructor(kind: StepError["kind"], message: string, o: { code?: string; attempts: number; hint: string }) {
    super(message);
    this.name = "StepError";
    Object.assign(this, { kind, code: o.code, attempts: o.attempts, hint: o.hint, exit: kind === "permanent" ? EXIT.permanent : kind === "exhausted" ? EXIT.exhausted : EXIT.breaker });
  }
}
class Failed extends Error {
  c: Classification;
  constructor(c: Classification) { super(c.cause); this.c = c; }
}
export const newBreaker = (clock: Clock = realClock) => createBreaker({ failureThreshold: 3, resetTimeoutMs: 30_000 }, clock);

export type StepOptions = {
  attempts: number; baseDelayMs: number; maxDelayMs: number; timeoutMs: number;
  breaker: Breaker; limiter?: Limiter; clock: Clock; random?: () => number; signal?: AbortSignal;
  onRetry?: (r: { attempt: number; of: number; delayMs: number; cause: string }) => void;
};
/** `attempt` runs once; it returns null on success or the classification of the failure; `signal` fires on timeout/Ctrl-C */
export type Attempt<T> = (signal: AbortSignal) => Promise<{ value: T } | Classification>;

export async function runStep<T>(name: string, attempt: Attempt<T>, o: StepOptions): Promise<T> {
  let calls = 0;
  let lastCause = "";
  const one = async (): Promise<T> => {
    if (o.signal?.aborted) throw new Interrupted();   // Ctrl-C during the backoff sleep: no new attempt
    calls++;
    const abort = new AbortController(), timer = new AbortController();
    const onAbort = () => abort.abort();
    o.signal?.addEventListener("abort", onAbort, { once: true });
    const timeout = o.clock.sleep(o.timeoutMs, timer.signal).then(() => {
      if (timer.signal.aborted) return new Promise<never>(() => {});
      abort.abort();
      throw new Failed({ kind: "transient", cause: `timed out after ${Math.round(o.timeoutMs / 1000)}s`, hint: "the step is too slow: raise --install-timeout or check your network" });
    });
    try {
      await o.limiter?.acquire(o.signal);
      const run = attempt(abort.signal);
      run.catch(() => {});   // a late failure after a timeout is already handled
      const r = await Promise.race([run, timeout]);
      if (o.signal?.aborted) throw new Interrupted();
      if ("value" in r) return r.value;
      throw new Failed(r);
    } catch (e) {
      if (e instanceof RateLimitError) throw new Failed({ kind: "transient", cause: "local rate limit", hint: "wait a moment" });
      throw e;
    } finally {
      timer.abort();
      o.signal?.removeEventListener("abort", onAbort);
    }
  };
  const judge = (x: { ok: boolean; error?: unknown }) => {
    const e = x.error;
    if (!x.ok && e instanceof Failed) lastCause = e.c.cause;
    return { retry: !x.ok && e instanceof Failed && e.c.kind === "transient", waitMs: e instanceof Failed ? e.c.waitMs : undefined };
  };
  const retryOpts = { attempts: o.attempts, baseDelayMs: o.baseDelayMs, maxDelayMs: o.maxDelayMs, maxRetryAfterMs: o.maxDelayMs, random: o.random ?? Math.random };
  const task = () => withRetry(one, judge, retryOpts, o.clock, {
    signal: o.signal,
    onRetry: (done, delayMs) => o.onRetry?.({ attempt: done + 1, of: o.attempts, delayMs, cause: lastCause }),
  });
  try {
    return await o.breaker.run(task, (err) => err instanceof Failed && err.c.kind === "transient");
  } catch (e) {
    if (e instanceof Interrupted || o.signal?.aborted) throw new Interrupted();
    if (e instanceof BreakerOpenError) throw new StepError("breaker", `${name}: stopped, too many recent failures (retry in ${Math.ceil(e.retryInMs / 1000)}s)`, { attempts: calls, hint: "the registry looks down: wait, or use --offline" });
    if (!(e instanceof Failed)) throw e;
    const { c } = e;
    if (c.kind === "permanent") throw new StepError("permanent", `${name} failed: ${c.cause}`, { code: c.code, attempts: calls, hint: c.hint });
    throw new StepError("exhausted", `${name}: gave up after ${calls} attempts: ${c.cause}`, { code: c.code, attempts: calls, hint: c.hint });
  }
}
