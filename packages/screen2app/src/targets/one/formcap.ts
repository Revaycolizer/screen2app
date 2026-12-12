// The shared helper every form endpoint imports (emitted once as forms/capped.ts when the app has a
// form): capped body read, Idempotency-Key length cap, and a bounded replay store.
import type { Model } from "../../core/model.ts";
import { header } from "./jsx.ts";

export const CAPPED_PATH = "forms/capped.ts";
export const hasForms = (m: Model): boolean => m.screens.some((s) => s.form);

const BODY = String.raw`export const MAX_BYTES = 65536;
const MAX_KEY = 128;
const MAX_SAVED = 1000;

const problem = (status: number, title: string, detail: string) =>
  new Response(JSON.stringify({ type: "about:blank", title, status, detail }), { status, headers: { "content-type": "application/problem+json" } });
export const tooLarge = () => problem(413, "Payload too large", "Body is over " + MAX_BYTES + " bytes");
export const badRequest = (detail: string) => problem(400, "Bad request", detail);

/** the body as text, or null once it passes MAX_BYTES (Content-Length first, then while streaming): nothing is parsed before the cap */
export async function readCapped(request: Request): Promise<string | null> {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BYTES) return null;
  const reader = request.body?.getReader();
  const decoder = new TextDecoder();
  let text = "";
  let size = 0;
  for (let r = await reader?.read(); r && !r.done; r = await reader?.read()) {
    size += r.value.byteLength;
    if (size > MAX_BYTES) return (await reader?.cancel(), null);
    text += decoder.decode(r.value, { stream: true });
  }
  return text + decoder.decode();
}

/** a JSON object from the capped body, or the 413 / 400 problem response */
export async function readObject(request: Request): Promise<Record<string, unknown> | Response> {
  const text = await readCapped(request);
  if (text === null) return tooLarge();
  let value: unknown;
  try { value = JSON.parse(text); } catch { value = undefined; }
  const isObject = typeof value === "object" && value !== null && !Array.isArray(value);
  return isObject ? (value as Record<string, unknown>) : badRequest("Body must be a JSON object");
}

/** the Idempotency-Key (empty when absent), or a 400 problem once it passes MAX_KEY characters */
export function keyOf(request: Request): string | Response {
  const key = request.headers.get("idempotency-key") ?? "";
  return key.length > MAX_KEY ? badRequest("Idempotency-Key is over " + MAX_KEY + " characters") : key;
}

/** replays by key; at most MAX_SAVED are kept, the oldest is dropped first (ids keep counting up) */
export function createReplay() {
  const saved = new Map<string, { id: number; values: unknown }>();
  let last = 0;
  return {
    get: (key: string) => (key ? saved.get(key) : undefined),
    put(key: string, values: unknown) {
      const entry = { id: ++last, values };
      if (!key) return entry;
      saved.set(key, entry);
      if (saved.size > MAX_SAVED) saved.delete(saved.keys().next().value as string);
      return entry;
    },
  };
}`;

export const cappedSource = (model: Model): string => `${header("form endpoint helpers: body cap, key cap, bounded replay store", model.title)}\n${BODY}`;
