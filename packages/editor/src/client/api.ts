export type Reply = { ok: boolean; body: any };

/** a JSON request to the editor's own server; a reply that is not JSON becomes an error instead of a crash */
export const post = (url: string, method: string, body: unknown, signal?: AbortSignal): Promise<Reply> =>
  fetch(url, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal })
    .then(async (r) => ({ ok: r.ok, body: await r.json().catch(() => ({ error: `the editor answered ${r.status} without a message` })) }))
    .catch((e) => ({ ok: false, body: { error: e?.name === "AbortError" ? "stopped" : "the editor could not be reached" } }));
