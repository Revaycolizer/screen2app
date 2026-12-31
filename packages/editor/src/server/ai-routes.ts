import { checkBaseUrl, WIRES, type Wire } from "../ai/providers.ts";
import { AiError, listModels, scrub } from "./ai-call.ts";
import { askModel } from "./ai-edit.ts";
import { keyFor, publicView, readStored, writeStored, type Stored } from "./ai-store.ts";
import { isDesign } from "./files.ts";
import { body, json } from "./http.ts";

const KEY_SHAPE = /^[\x21-\x7e]{1,512}$/; // visible characters only: no spaces, no line breaks, so it cannot smuggle a header

const fail = (e: unknown, key?: string) => {
  const err = e instanceof AiError ? e : new AiError(e instanceof Error ? e.message : "something went wrong");
  return json({ error: scrub(err.message, key), problems: err.problems?.map((p) => scrub(p, key)) }, err.problems ? 422 : 502);
};

/** the key in a request body, if there is one and it is shaped like a key */
function typedKey(b: Record<string, unknown>): string | undefined | Response {
  if (typeof b.key !== "string" || !b.key.trim()) return undefined;
  const k = b.key.trim();
  return KEY_SHAPE.test(k) ? k : json({ error: "that does not look like an API key: no spaces or line breaks" }, 400);
}

async function save(dir: string, req: Request): Promise<Response> {
  const b = await body(req);
  const url = checkBaseUrl(String(b.baseUrl ?? ""));
  if (!url.ok) return json({ error: url.error }, 400);
  if (!WIRES.includes(b.wire as Wire)) return json({ error: "unknown protocol" }, 400);
  const model = String(b.model ?? "").trim();
  if (!model || model.length > 200) return json({ error: "choose a model" }, 400);
  const k = typedKey(b);
  if (k instanceof Response) return k;
  const prev = readStored(dir);
  const origin = new URL(url.url).origin;
  let { key, keyOrigin } = prev ?? ({} as Partial<Stored>);
  if (b.clearKey === true) key = keyOrigin = undefined;
  if (k) [key, keyOrigin] = [k, origin];
  else if (keyOrigin !== origin) key = keyOrigin = undefined; // a saved key stays with the address it was entered for
  const next: Stored = { provider: String(b.provider ?? "custom").slice(0, 40), wire: b.wire as Wire, baseUrl: url.url, model, key, keyOrigin };
  writeStored(dir, next);
  return json({ settings: publicView(next) });
}

async function models(dir: string, req: Request): Promise<Response> {
  const b = await body(req);
  const prev = readStored(dir);
  const url = checkBaseUrl(String(b.baseUrl ?? prev?.baseUrl ?? ""));
  if (!url.ok) return json({ error: url.error }, 400);
  const wire = (b.wire ?? prev?.wire) as Wire;
  if (!WIRES.includes(wire)) return json({ error: "unknown protocol" }, 400);
  const k = typedKey(b);
  if (k instanceof Response) return k;
  const key = k ?? (prev ? keyFor(prev, url.url) : undefined);
  try {
    return json({ models: await listModels({ wire, baseUrl: url.url, key }, req.signal) });
  } catch (e) {
    return fail(e, key);
  }
}

async function ask(dir: string, req: Request): Promise<Response> {
  const b = await body(req);
  const st = readStored(dir);
  if (!st) return json({ error: "Set up an AI provider first" }, 409);
  if (typeof b.request !== "string" || !b.request.trim() || b.request.length > 4000) return json({ error: "write what you want changed (up to 4000 characters)" }, 400);
  if (!isDesign(b.design)) return json({ error: "not a screen2app design" }, 400);
  const key = keyFor(st);
  try {
    return json(await askModel({ wire: st.wire, baseUrl: st.baseUrl, model: st.model, key }, b.request.trim(), b.design, req.signal));
  } catch (e) {
    return fail(e, key);
  }
}

/** /api/ai/*: the settings (the key can be written, never read), the model list and the edit itself */
export async function aiRoute(dir: string, req: Request, path: string): Promise<Response | null> {
  if (req.method === "GET" && path === "/api/ai/settings") {
    const st = readStored(dir);
    return json({ settings: st ? publicView(st) : null });
  }
  if (req.method === "PUT" && path === "/api/ai/settings") return save(dir, req);
  if (req.method === "POST" && path === "/api/ai/models") return models(dir, req);
  if (req.method === "POST" && path === "/api/ai/ask") return ask(dir, req);
  return null;
}
