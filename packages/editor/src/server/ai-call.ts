import type { Wire } from "../ai/providers.ts";

export type Cfg = { wire: Wire; baseUrl: string; model: string; key?: string };
export type Msg = { role: "user" | "assistant"; content: string };

/** a failure with a message that is safe to show (the key is already removed from it) */
export class AiError extends Error {
  problems?: string[];
  constructor(message: string, problems?: string[]) {
    super(message);
    this.problems = problems;
  }
}

const LIMIT = 8_000_000;
const TIMEOUT_MS = 120_000;

/** take the key out of any text before it can be shown or logged */
export const scrub = (text: string, key?: string): string =>
  key ? text.split(key).join("[hidden]").split(encodeURIComponent(key)).join("[hidden]") : text;

const headers = (c: Pick<Cfg, "wire" | "key">): Record<string, string> => {
  const h: Record<string, string> = { "content-type": "application/json" };
  if (c.wire === "anthropic") h["anthropic-version"] = "2023-06-01";
  if (c.key) c.wire === "anthropic" ? (h["x-api-key"] = c.key) : (h.authorization = `Bearer ${c.key}`);
  return h;
};

function detail(text: string): string {
  try {
    const j = JSON.parse(text);
    const m = j?.error?.message ?? j?.error ?? j?.message;
    if (typeof m === "string") return m.slice(0, 400);
  } catch { /* not JSON */ }
  return text.slice(0, 300);
}

function unreachable(c: Cfg, e: unknown): AiError {
  const e2 = e as { name?: string; message?: string; cause?: { message?: string } };
  if (e2?.name === "TimeoutError") return new AiError(`no answer from ${new URL(c.baseUrl).host} within ${TIMEOUT_MS / 1000} seconds`);
  if (e2?.name === "AbortError") return new AiError("stopped");
  if (`${e2?.cause?.message ?? ""} ${e2?.message ?? ""}`.toLowerCase().includes("redirect")) return new AiError("the provider tried to redirect the request. That is refused so your key can never be sent to another address.");
  return new AiError(`cannot reach ${new URL(c.baseUrl).host}`);
}

/** one request to the provider: no redirects (the key would follow them), a time limit and a size limit */
async function call(c: Cfg, path: string, init: RequestInit, signal?: AbortSignal): Promise<any> {
  const signals = [AbortSignal.timeout(TIMEOUT_MS), ...(signal ? [signal] : [])];
  let r: Response;
  try {
    r = await fetch(c.baseUrl + path, { ...init, headers: headers(c), redirect: "error", signal: AbortSignal.any(signals) });
  } catch (e) {
    throw unreachable(c, e);
  }
  if (Number(r.headers.get("content-length") ?? 0) > LIMIT) throw new AiError("the provider's answer is too large");
  const text = await r.text();
  if (text.length > LIMIT) throw new AiError("the provider's answer is too large");
  if (!r.ok) throw new AiError(`${r.status}: ${scrub(detail(text), c.key)}`);
  try { return JSON.parse(text); } catch { throw new AiError("the provider did not answer with JSON"); }
}

/** the models the provider offers: also proves that the address and key work */
export async function listModels(c: Omit<Cfg, "model">, signal?: AbortSignal): Promise<string[]> {
  const j = await call({ ...c, model: "" }, "/models", { method: "GET" }, signal);
  const ids = (Array.isArray(j?.data) ? j.data : Array.isArray(j?.models) ? j.models : []).map((m: { id?: string; name?: string }) => String(m.id ?? m.name ?? "").replace(/^models\//, ""));
  return [...new Set<string>(ids.filter(Boolean))].sort();
}

/** ask the model and get its text back, in either wire format */
export async function complete(c: Cfg, system: string, messages: Msg[], signal?: AbortSignal): Promise<string> {
  const anthropic = c.wire === "anthropic";
  const payload = anthropic ? { model: c.model, max_tokens: 16000, system, messages } : { model: c.model, messages: [{ role: "system", content: system }, ...messages] };
  const j = await call(c, anthropic ? "/messages" : "/chat/completions", { method: "POST", body: JSON.stringify(payload) }, signal);
  const raw = anthropic ? j?.content : j?.choices?.[0]?.message?.content;
  const text = Array.isArray(raw) ? raw.filter((p: { type?: string }) => p.type === "text" || p.type === undefined).map((p: { text?: string }) => p.text ?? "").join("") : raw;
  if (typeof text !== "string" || !text.trim()) throw new AiError("the model returned no text");
  return text;
}
