// Time source for the resilience layer. Inject `FakeClock` in tests: no real waiting.

export type Clock = {
  now(): number;
  /** resolves after `ms`; rejects nothing; an aborted signal cancels the timer and resolves */
  sleep(ms: number, signal?: AbortSignal): Promise<void>;
};

export const realClock: Clock = {
  now: () => Date.now(),
  sleep: (ms, signal) =>
    new Promise<void>((resolve) => {
      if (signal?.aborted) return resolve();
      const id = setTimeout(resolve, Math.max(0, ms));
      signal?.addEventListener("abort", () => {
        clearTimeout(id);
        resolve();
      }, { once: true });
    }),
};

type Timer = { at: number; seq: number; resolve: () => void };

/** A manual clock: `sleep` registers a timer, `advance`/`next` move time and fire timers. */
export class FakeClock implements Clock {
  t: number;
  timers: Timer[] = [];
  /** every requested sleep, in order, for assertions on backoff */
  sleeps: number[] = [];
  private seq = 0;

  constructor(start = 0) {
    this.t = start;
  }

  now(): number {
    return this.t;
  }

  sleep(ms: number, signal?: AbortSignal): Promise<void> {
    this.sleeps.push(ms);
    return new Promise<void>((resolve) => {
      const timer = { at: this.t + Math.max(0, ms), seq: this.seq++, resolve };
      this.timers.push(timer);
      signal?.addEventListener("abort", () => {
        this.timers = this.timers.filter((x) => x !== timer);
        resolve();
      }, { once: true });
    });
  }

  /** moves time forward and fires every timer that is due, earliest first */
  advance(ms: number): void {
    this.t += ms;
    const due = this.timers.filter((x) => x.at <= this.t).sort((a, b) => a.at - b.at || a.seq - b.seq);
    this.timers = this.timers.filter((x) => x.at > this.t);
    for (const x of due) x.resolve();
  }

  /** jumps to the next pending timer; false when none is pending */
  next(): boolean {
    if (this.timers.length === 0) return false;
    const at = Math.min(...this.timers.map((x) => x.at));
    this.advance(Math.max(0, at - this.t));
    return true;
  }
}
