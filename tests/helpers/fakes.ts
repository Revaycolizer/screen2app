// Test helpers: drive a promise on a FakeClock, and a scripted fake server (no real network).
import type { FakeClock } from "../../packages/resilience/clock.ts";

const tick = () => new Promise<void>((r) => setImmediate(r));

/** settles `p` by firing the fake clock's timers whenever the work is waiting on time */
export async function drive<T>(clock: FakeClock, p: Promise<T>): Promise<T> {
  let done = false;
  const watched = p.finally(() => {
    done = true;
  });
  watched.catch(() => {});
  for (let i = 0; i < 10_000 && !done; i++) {
    await tick();
    if (!done && !clock.next()) await tick();
  }
  return watched;
}

export type Reply = number | "network" | "hang" | { status: number; headers?: Record<string, string>; body?: unknown };

/** a fake fetch that answers each call with the next scripted reply and records the calls */
export function fakeServer(script: Reply[], clock?: FakeClock) {
  const calls: { url: string; at: number; headers: Headers; method: string }[] = [];
  const fetch = (url: string, init: RequestInit): Promise<Response> => {
    calls.push({ url, at: clock?.now() ?? 0, headers: new Headers(init.headers), method: init.method ?? "GET" });
    const r = script.length > 1 ? script.shift()! : script[0];
    if (r === "network") return Promise.reject(new TypeError("fetch failed"));
    if (r === "hang") return new Promise<Response>(() => {});
    const spec = typeof r === "number" ? { status: r } : r;
    return Promise.resolve(new Response(JSON.stringify(spec.body ?? { ok: spec.status < 400 }), { status: spec.status, headers: spec.headers }));
  };
  return { fetch, calls };
}
