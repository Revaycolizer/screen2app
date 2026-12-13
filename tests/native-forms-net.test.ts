// A validated app under the native flag: its net.ts keeps the problem tap on every platform.
import assert from "node:assert/strict";
import { symlinkSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { generateToDir } from "../packages/screen2app/src/index.ts";
import { root } from "./helpers/cli-io.ts";
import { example, NATIVE, withNative } from "./helpers/native.ts";
import { mkTmp } from "./helpers/tmp.ts";

const out = join(mkTmp(join(process.env.TMPDIR ?? "/tmp", "nf-")), "app");
generateToDir(example("ledger"), out, { target: "one", pageSize: 2, extra: { native: NATIVE } });
symlinkSync(join(root, "node_modules"), join(out, "node_modules"));
type Net = { client: { getJson(p: string, q?: Record<string, unknown>): Promise<unknown> }; tap: { take: unknown } };

/** loads a fresh net.ts under `platform`; returns the answer and how many requests reached the global fetch */
async function run(platform: string | undefined, tag: string) {
  const prev = { env: process.env.ONE_PLATFORM, fetch: globalThis.fetch };
  let seen = 0;
  if (platform === undefined) delete process.env.ONE_PLATFORM; else process.env.ONE_PLATFORM = platform;
  globalThis.fetch = (async () => { seen++; return new Response("{}", { status: 200 }); }) as unknown as typeof fetch;
  try {
    const net = (await import(`${join(out, "net.ts")}?${tag}`)) as Net;
    const body = await net.client.getJson("/api/lists/g-home-list", { limit: 2, cursor: null }).catch(() => null);
    return { seen, body, take: typeof net.tap.take };
  } finally {
    globalThis.fetch = prev.fetch;
    if (prev.env === undefined) delete process.env.ONE_PLATFORM; else process.env.ONE_PLATFORM = prev.env;
  }
}

test("a design without validated forms gets no problem tap", () => {
  assert.doesNotMatch(withNative(example("pantry")).get("net.ts")!, /createProblemTap/);
});

test("sample mode: the web platform reaches the real fetch, a device is answered by the sample rows", async () => {
  const web = await run("web", "w");
  assert.ok(web.seen >= 1);
  assert.equal(web.take, "function");
  const dev = await run(undefined, "n");
  assert.equal(dev.seen, 0);
  assert.ok(dev.body && typeof dev.body === "object" && Object.keys(dev.body).length > 0);
  assert.equal(dev.take, "function");
});

test("URL mode: net.ts carries the base URL and no sample fetch", () => {
  const net = withNative(example("ledger"), { dataUrl: "http://127.0.0.1:4173" }).get("net.ts")!;
  assert.match(net, /baseUrl/);
  assert.doesNotMatch(net, /createSampleFetch/);
  assert.match(net, /createProblemTap\(\)/);
});

test("URL mode: a base URL in the client tuning survives on the web platform", () => {
  const net = withNative(example("ledger"), { dataUrl: "http://127.0.0.1:4173" }).get("net.ts")!;
  const call = net.split("\n").find((l) => l.includes("configureClient({"))!;
  assert.match(call, /\{ \.\.\.tuning, fetch: tap\.fetch, \.\.\.\(P === "web" \? \{\} : \{ baseUrl: "http:\/\/127\.0\.0\.1:4173" \}\) \}/);
  assert.doesNotMatch(call.replace(/\.\.\.\(.*\)/, ""), /baseUrl/);
});
