// A flag-on app keeps the plain network client when it runs as a web build.
import assert from "node:assert/strict";
import { symlinkSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { generateToDir } from "../packages/screen2app/src/index.ts";
import { root } from "./helpers/cli-io.ts";
import { example, NATIVE } from "./helpers/native.ts";
import { mkTmp } from "./helpers/tmp.ts";

const out = join(mkTmp(join(process.env.TMPDIR ?? "/tmp", "ws-")), "app");
generateToDir(example("pantry"), out, { target: "one", pageSize: 2, extra: { native: NATIVE } });
symlinkSync(join(root, "node_modules"), join(out, "node_modules"));
type Net = { client: { getJson(p: string, q?: Record<string, unknown>): Promise<unknown> } };

/** loads a fresh net.ts under `platform`; returns how many requests reached the global fetch */
async function run(platform: string | undefined, tag: string) {
  const prev = { env: process.env.ONE_PLATFORM, fetch: globalThis.fetch };
  let seen = 0;
  if (platform === undefined) delete process.env.ONE_PLATFORM; else process.env.ONE_PLATFORM = platform;
  globalThis.fetch = (async () => { seen++; return new Response("{}", { status: 200 }); }) as unknown as typeof fetch;
  try {
    const { client } = (await import(`${join(out, "net.ts")}?${tag}`)) as Net;
    await client.getJson("/api/lists/g-home-list", { limit: 2, cursor: null }).catch(() => null);
    return seen;
  } finally {
    globalThis.fetch = prev.fetch;
    if (prev.env === undefined) delete process.env.ONE_PLATFORM; else process.env.ONE_PLATFORM = prev.env;
  }
}

test("ONE_PLATFORM=web: no sample fetch, the request goes to the real fetch", async () => {
  assert.ok((await run("web", "w")) >= 1);
});

test("platform unset: the sample fetch answers and the real fetch is not used", async () => {
  assert.equal(await run(undefined, "n"), 0);
});
