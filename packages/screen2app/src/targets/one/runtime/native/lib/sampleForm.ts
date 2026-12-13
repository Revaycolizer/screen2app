// The in-app form endpoint: stores each submit once per Idempotency-Key, like the server route.
// Imports nothing: the replay store and the optional server-rule check are passed in.
type Saved = { id: number };
type Replay = { get(key: string): Saved | undefined; put(key: string, v: unknown): Saved };
type Check = (values: Record<string, unknown>) => Promise<{ body: unknown } | null>;
type Reply = { status: number; body: unknown; headers?: Record<string, string> };

const MAX = 65536;
const MAX_KEY = 128;
const bytes = (s: string) => new TextEncoder().encode(s).byteLength;
const PROBLEM = { "content-type": "application/problem+json" };
const problem = (status: number, title: string, detail: string): Reply => ({ status, headers: PROBLEM, body: { type: "about:blank", title, status, detail } });

function keyOf(headers: unknown): string {
  if (!headers) return "";
  if (typeof (headers as Headers).get === "function") return (headers as Headers).get("idempotency-key") ?? "";
  const h = headers as Record<string, string>;
  const name = Object.keys(h).find((k) => k.toLowerCase() === "idempotency-key");
  return name ? String(h[name]) : "";
}

export function createFormRoute(opts: { replay: Replay; check?: Check }) {
  return {
    async serve(_url: unknown, init?: RequestInit): Promise<Reply> {
      const key = keyOf(init?.headers);
      if (key.length > MAX_KEY) return problem(400, "Bad request", `Idempotency-Key is over ${MAX_KEY} characters`);
      const text = typeof init?.body === "string" ? init.body : "";
      if (text.length > MAX || bytes(text) > MAX) return problem(413, "Payload too large", `Body is over ${MAX} bytes`);
      let values: unknown;
      try { values = JSON.parse(text); } catch { values = undefined; }
      if (typeof values !== "object" || values === null || Array.isArray(values)) return problem(400, "Bad request", "Body must be a JSON object");
      const bad = await opts.check?.(values as Record<string, unknown>);
      if (bad) return { status: 422, headers: PROBLEM, body: bad.body };
      const prior = opts.replay.get(key);
      const entry = prior ?? opts.replay.put(key, values);
      return { status: 200, body: { ok: true, id: entry.id, replay: !!prior } };
    },
  };
}
