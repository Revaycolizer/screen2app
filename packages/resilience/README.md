# @screen2app/resilience

Retry, circuit breaker and rate limiting for any `fetch`-based TypeScript code. No dependencies,
no framework, no globals beyond `fetch`, `AbortController`, `Headers` and `setTimeout`.
Every network or backend call a generated screen makes (lists, form submits) goes
through `client.ts`. Copy the folder or import the package.

| file | what it does |
|---|---|
| `retry.ts` | `withRetry(task, judge, options, clock)`: exponential backoff, equal jitter, cap, max attempts |
| `breaker.ts` | `createBreaker`: closed / open / half-open, threshold, reset timeout, one probe |
| `limiter.ts` | `createLimiter`: token bucket, waits up to `maxWaitMs` then rejects, `pauseUntil` |
| `client.ts` | `createClient`: breaker -> retry -> (limiter -> timeout -> fetch), JSON helpers |
| `clock.ts` | `realClock` and `FakeClock` (manual timers, for tests) |
| `errors.ts` | `HttpError`, `TimeoutError`, `RateLimitError`, Retry-After parsing |

## Usage

```ts
import { createClient } from "./packages/resilience/client.ts";

const api = createClient({
  baseUrl: "https://api.example.test",
  timeoutMs: 8_000,
  retry: { attempts: 4, baseDelayMs: 250, maxDelayMs: 4_000 },
  breaker: { failureThreshold: 5, resetTimeoutMs: 15_000 },
  limiter: { capacity: 10, refillPerSecond: 5, maxWaitMs: 2_000 },
});

const page = await api.getJson<{ items: unknown[] }>("/items", { limit: 20 });
await api.postJson("/items", { name: "Eggs" }); // sends one Idempotency-Key for all attempts

// show the breaker state on a screen
const stop = api.onBreakerChange((state) => console.log("service is", state));
```

Apps that want one shared instance use `getClient()` and call `configureClient(options)` once.

## Rules it follows

- Retries network errors, timeouts, 429 and 5xx. Never retries other 4xx.
- `Retry-After` (seconds or HTTP date) sets the least wait before the retry and pauses the
  limiter for every caller. A wait above `retry.maxRetryAfterMs` (default 30 s) gives up instead,
  and the limiter pause is clamped to that same value, so one response cannot lock the client out.
- `Retry-After` is ignored when malformed (`1e3`, `0x10`, `-5`, blank, non-IMF dates) or above 1 h
  (`RETRY_AFTER_CEILING_MS` in `errors.ts`); the normal backoff applies instead.
- The breaker counts network errors, timeouts and 5xx after retries; 429 and 4xx mean the
  service is up. While open, calls fail fast with `BreakerOpenError` (it carries `retryInMs`).
- Each retry takes a limiter token, so retries cannot storm a struggling service.
- Non-GET requests carry one `Idempotency-Key` across their retries; servers should dedupe on it.

## Testing with a fake clock

```ts
import { FakeClock } from "./packages/resilience/clock.ts";
const clock = new FakeClock();
const api = createClient({ clock, fetch: fakeFetch, retry: { random: () => 1 } });
// advance time with clock.next() / clock.advance(ms); clock.sleeps lists every backoff wait
```

The tests in `tests/resilience-*.test.ts` (outside this folder) cover backoff growth and cap,
no retry on 4xx, Retry-After, timeouts, breaker threshold, fail fast, half-open probe, limiter
delay and rejection, and idempotent retries.
