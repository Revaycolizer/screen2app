// Wheel-scroll probe for a backend list: serves N rows through a fetch intercept, scrolls with real
// wheel events and reports the requests. Usage: node tests/helpers/browser/scrollprobe.ts <baseUrl> [rows] [wheels]
import { launch, open, evaluate, sleep } from "./cdp.ts";

export type Probe = { requests: { cursor: string | null; limit: number }[]; rowsShown: number; listScrollTop: number; pages: number; sentinelDupes: number };

const enc = (i: number) => Buffer.from("k:" + String(i).padStart(4, "0")).toString("base64url");
const row = (i: number) => ({ id: "r" + i, seq: String(i).padStart(4, "0"), label: "Row " + i, supporting: "s", icon: null, icon2: null, variant: "", to: null, t: null, height: null, noImage: false, src: null, fill: null });

export async function probe(base: string, total = 240, wheels = 40, port = 9336, want = Infinity): Promise<Probe> {
  const s = await launch(port);
  const requests: Probe["requests"] = [];
  try {
    await s.send("Fetch.enable", { patterns: [{ urlPattern: "*/api/lists/*", requestStage: "Request" }] });
    s.on("Fetch.requestPaused", (p: any) => {
      const u = new URL(p.request.url);
      const limit = Number(u.searchParams.get("limit") ?? 20);
      const c = u.searchParams.get("cursor");
      requests.push({ cursor: c, limit });
      const from = c ? Number(Buffer.from(c, "base64url").toString().slice(2)) + 1 : 0;
      const items = Array.from({ length: Math.min(limit, Math.max(0, total - from)) }, (_, k) => row(from + k));
      const next = from + items.length < total ? enc(from + items.length - 1) : null;
      void s.send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "application/json" }], body: Buffer.from(JSON.stringify({ items, nextCursor: next })).toString("base64") });
    });
    await open(s, base, 412, 892, false, 2500);
    for (let i = 0; i < wheels; i++) {
      await s.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: 200, y: 450, deltaX: 0, deltaY: 300 });
      await sleep(250);
      if (requests.length >= want) break; // enough pages: slow machines need more wheels, not a longer fixed run
    }
    await sleep(500); // let a duplicate cursor request show up
    const st = await evaluate(s, `(() => { const l = document.querySelector('[data-scroll=list]') ?? document.querySelector('main[data-screen]'); return { rows: document.querySelectorAll('[data-list] [data-part]').length, top: l.scrollTop }; })()`);
    const seen = new Set<string | null>();
    let dupes = 0;
    for (const r of requests) { if (seen.has(r.cursor)) dupes++; seen.add(r.cursor); }
    return { requests, rowsShown: st.rows, listScrollTop: st.top, pages: requests.length, sentinelDupes: dupes };
  } finally { s.close(); }
}

if (process.argv[1]?.endsWith("scrollprobe.ts")) {
  const r = await probe(process.argv[2], Number(process.argv[3] ?? 240), Number(process.argv[4] ?? 40));
  console.log(JSON.stringify({ pages: r.pages, rowsShown: r.rowsShown, scrollTop: r.listScrollTop, dupCursorRequests: r.sentinelDupes, cursors: r.requests.length }));
}
