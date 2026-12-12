// Errors and response classification shared by the client and its tests.
import { RateLimitError } from "./limiter.ts";

export { RateLimitError };

export class HttpError extends Error {
  status: number;
  constructor(status: number) {
    super("HTTP " + status);
    this.name = "HttpError";
    this.status = status;
  }
}
export class TimeoutError extends Error {
  constructor() {
    super("request timed out");
    this.name = "TimeoutError";
  }
}

export const retryableStatus = (s: number) => s === 429 || s >= 500;
/** network errors and timeouts; not our own rejections (rate limit, HTTP status) */
export const transient = (e: unknown) => !(e instanceof HttpError || e instanceof RateLimitError);
/** no Retry-After above this is believed (1 h); such a value is ignored, not clamped */
export const RETRY_AFTER_CEILING_MS = 3_600_000;
const HTTP_DATE = /^[A-Z][a-z]{2}, \d{2} [A-Z][a-z]{2} \d{4} \d{2}:\d{2}:\d{2} GMT$/;
/** Retry-After as whole seconds or an IMF-fixdate, in ms from `now`; undefined when absent, malformed,
 *  negative or above RETRY_AFTER_CEILING_MS (RFC 9110: `1e3`, `0x10`, `-5`, blanks are garbage) */
export function retryAfterMs(value: string | null, now: number): number | undefined {
  const v = value?.trim();
  if (!v) return undefined;
  let ms: number;
  if (/^\d{1,7}$/.test(v)) ms = Number(v) * 1000;
  else if (HTTP_DATE.test(v) && !Number.isNaN(Date.parse(v))) ms = Math.max(0, Date.parse(v) - now);
  else return undefined;
  return ms > RETRY_AFTER_CEILING_MS ? undefined : ms;
}
