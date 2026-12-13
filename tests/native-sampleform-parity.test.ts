// The in-app sample form route answers like the web form route for the same requests.
import assert from "node:assert/strict";
import { readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { generateToDir } from "../packages/screen2app/src/index.ts";
import { root } from "./helpers/cli-io.ts";
import { example, NATIVE } from "./helpers/native.ts";
import { mkTmp } from "./helpers/tmp.ts";

type Call = { key?: string; body: string };
type Seen = { status: number; type: string | null; detail?: string; json?: unknown };
type Pair = { web: (c: Call) => Promise<Seen>; sample: (c: Call) => Promise<Seen> };

const URL_ = "http://localhost/api/forms/x";
const mk = (c: Call) => ({ method: "POST", body: c.body, headers: c.key === undefined ? {} : { "idempotency-key": c.key } });

async function pair(name: string, ident: string): Promise<Pair> {
  const out = join(mkTmp(join(process.env.TMPDIR ?? "/tmp", "par-")), "app");
  generateToDir(example(name), out, { target: "one", pageSize: 2, extra: { native: NATIVE } });
  symlinkSync(join(root, "node_modules"), join(out, "node_modules"));
  const src = join(out, "routes/api/forms", `${ident}+api.ts`), copy = join(out, "routes/api/forms", `${ident}.web.ts`);
  writeFileSync(copy, readFileSync(src, "utf8").replace('import { createAPIRoute } from "one";', "const createAPIRoute = (f: any) => f;"));
  const web = (await import(copy)) as { POST(r: Request): Promise<Response> };
  const sampleMod = (await import(join(out, "native/sampleForm.ts"))) as { createFormRoute(o: unknown): { serve(u: string, i: unknown): Promise<any> } };
  const capped = (await import(join(out, "forms/capped.ts"))) as { createReplay(): unknown };
  const route = sampleMod.createFormRoute({ replay: capped.createReplay() });
  return {
    web: async (c) => {
      const r = await web.POST(new Request(URL_, mk(c) as RequestInit));
      const json = await r.json();
      return { status: r.status, type: r.status === 200 ? null : r.headers.get("content-type"), detail: json.detail, json: r.status === 200 ? json : undefined };
    },
    sample: async (c) => {
      const r = await route.serve(URL_, mk(c));
      return { status: r.status, type: r.status === 200 ? null : (r.headers?.["content-type"] ?? null), detail: r.body.detail, json: r.status === 200 ? r.body : undefined };
    },
  };
}
const same = async (p: Pair, c: Call, status: number, detail?: string) => {
  const [w, s] = [await p.web(c), await p.sample(c)];
  assert.equal(w.status, status, "web status");
  assert.deepEqual(s, w, "sample answers like web");
  if (detail) { assert.equal(w.detail, detail); assert.equal(w.type, "application/problem+json"); }
};
const enc = new TextEncoder();
const EURO = "\u20ac";
const sized = (bytes: number) => {  // {"a":"..."} of exactly `bytes` bytes, euro and x mixed
  const fill = bytes - 8, euros = Math.floor(fill / 3) - 1, body = JSON.stringify({ a: EURO.repeat(euros) + "x".repeat(fill - 3 * euros) });
  assert.equal(enc.encode(body).length, bytes);
  return body;
};
const BIG = "Body is over 65536 bytes", KEY = "Idempotency-Key is over 128 characters";
const wide = JSON.stringify({ a: EURO.repeat(30000) });

type Row = [string, Call, number, string?];
const ROWS: Row[] = [
  ["key of 129 characters", { key: "k".repeat(129), body: "{}" }, 400, KEY],
  ["key of 128 characters", { key: "k".repeat(128), body: "{}" }, 200],
  ["wide characters over the byte cap", { key: "w1", body: wide }, 413, BIG],
  ["exactly 65536 bytes", { key: "w2", body: sized(65536) }, 200],
  ["65537 bytes", { key: "w3", body: sized(65537) }, 413, BIG],
  ["bad key and oversize body: the key answers first", { key: "k".repeat(129), body: sized(65537) }, 400, KEY],
  ["array body", { key: "w4", body: "[1]" }, 400, "Body must be a JSON object"],
];
// the exact-cap success needs a valid amount on the validated route, so only pantry runs every row
const LEDGER = new Set([0, 2, 5, 4]);
for (const [name, ident, keep] of [["pantry", "AddScreen", (_: number) => true], ["ledger", "AddAmountScreen", (i: number) => LEDGER.has(i)]] as const) {
  ROWS.forEach(([label, call, status, detail], i) => {
    if (keep(i)) test(`${name}: ${label} agrees with the web route`, async () => same(await pair(name, ident), call, status, detail));
  });
}
