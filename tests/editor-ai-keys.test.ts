import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { checkBaseUrl, PRESETS } from "../packages/editor/src/ai/providers.ts";
import { editor, fake } from "./ai-fake.ts";

const SECRET = "sk-test-0123456789abcdef-SECRET";
const base = { provider: "custom", wire: "openai", model: "m1" };

test("addresses: https anywhere, http only on this computer, nothing hidden in the address", () => {
  const ok = (u: string) => checkBaseUrl(u).ok;
  assert.ok(ok("https://api.example.com/v1") && ok("http://localhost:11434/v1") && ok("http://127.0.0.1:8080"));
  assert.ok(!ok("http://api.example.com/v1") && !ok("ftp://x.com") && !ok("nonsense"));
  assert.ok(!ok("https://user:pw@api.example.com/v1") && !ok("https://api.example.com/v1?key=1") && !ok("https://api.example.com/v1#x"));
  assert.equal((checkBaseUrl("https://api.example.com/v1/") as { url: string }).url, "https://api.example.com/v1");
  for (const p of PRESETS.filter((x) => x.baseUrl)) assert.ok(ok(p.baseUrl), p.id);
});

test("the key is written to a private file and is never sent back to the browser", async () => {
  const e = editor({ frames: [], groups: [] });
  const put = await e.settings({ ...base, baseUrl: "https://api.example.com/v1", key: SECRET });
  const text = await put.text();
  assert.equal(put.status, 200);
  assert.ok(!text.includes(SECRET) && JSON.parse(text).settings.hasKey === true);
  const got = await (await e.call("GET", "/api/ai/settings")).text();
  assert.ok(!got.includes(SECRET) && !got.includes("keyOrigin"));
  assert.ok(readFileSync(join(e.aiDir, "ai.json"), "utf8").includes(SECRET));
  if (process.platform !== "win32") {
    assert.equal(statSync(join(e.aiDir, "ai.json")).mode & 0o777, 0o600);
    assert.equal(statSync(e.aiDir).mode & 0o777, 0o700);
  }
});

test("a saved key follows its address: change the address and the key is dropped", async () => {
  const e = editor({ frames: [], groups: [] });
  await e.settings({ ...base, baseUrl: "https://api.example.com/v1", key: SECRET });
  const same = JSON.parse(await (await e.settings({ ...base, baseUrl: "https://api.example.com/v1", model: "m2" })).text());
  assert.equal(same.settings.hasKey, true);
  const moved = JSON.parse(await (await e.settings({ ...base, baseUrl: "https://evil.example.org/v1" })).text());
  assert.equal(moved.settings.hasKey, false);
  assert.ok(!readFileSync(join(e.aiDir, "ai.json"), "utf8").includes(SECRET));
});

test("a key can be removed, and bad keys or addresses are refused", async () => {
  const e = editor({ frames: [], groups: [] });
  await e.settings({ ...base, baseUrl: "https://api.example.com/v1", key: SECRET });
  const gone = JSON.parse(await (await e.settings({ ...base, baseUrl: "https://api.example.com/v1", clearKey: true })).text());
  assert.equal(gone.settings.hasKey, false);
  for (const bad of [{ key: "has space" }, { key: "line\nbreak" }, { baseUrl: "http://api.example.com/v1" }, { baseUrl: "https://u:p@a.com/v1" }, { model: "" }, { wire: "soap" }]) {
    assert.equal((await e.settings({ ...base, baseUrl: "https://api.example.com/v1", ...bad })).status, 400, JSON.stringify(bad));
  }
});

test("a web page on another site cannot reach the settings", async () => {
  const e = editor({ frames: [], groups: [] });
  assert.equal((await e.call("GET", "/api/ai/settings", undefined, { origin: "https://evil.example.org" })).status, 403);
  assert.equal((await e.call("PUT", "/api/ai/settings", { ...base, baseUrl: "https://a.com/v1" }, { origin: "https://evil.example.org" })).status, 403);
});

test("the key goes only to the saved address, as a header, and the provider's redirects are refused", async () => {
  const other = await fake(() => ({ json: { data: [] } }));
  const first = await fake((_r, _n) => ({ status: 302, headers: { location: other.url + "/models" } }));
  const e = editor({ frames: [], groups: [] });
  await e.settings({ ...base, baseUrl: first.url, key: SECRET });
  const r = await e.call("POST", "/api/ai/models", {});
  const text = await r.text();
  assert.equal(r.status, 502);
  assert.match(text, /redirect/);
  assert.equal(first.seen[0].headers.authorization, `Bearer ${SECRET}`);
  assert.equal(other.seen.length, 0, "the other address never got a request");
  assert.ok(!text.includes(SECRET));
  await first.close(); await other.close();
});

test("a key stored for another address is not sent, and an error that echoes the key is scrubbed", async () => {
  const p = await fake((r) => (r.headers.authorization ? { status: 401, json: { error: { message: `bad key ${SECRET}` } } } : { json: { data: [{ id: "models/b" }, { id: "a" }] } }));
  const e = editor({ frames: [], groups: [] });
  await e.settings({ ...base, baseUrl: p.url, key: SECRET });
  const bad = await e.call("POST", "/api/ai/models", {});
  const text = await bad.text();
  assert.equal(bad.status, 502);
  assert.ok(text.includes("401") && !text.includes(SECRET) && text.includes("[hidden]"));
  const draft = await e.call("POST", "/api/ai/models", { baseUrl: p.url.replace("127.0.0.1", "localhost"), wire: "openai" });
  assert.deepEqual(JSON.parse(await draft.text()).models, ["a", "b"]);
  assert.equal(p.seen.at(-1)!.headers.authorization, undefined, "a different address got no key");
  await p.close();
});

test("the Anthropic format sends the key in x-api-key", async () => {
  const p = await fake(() => ({ json: { data: [{ id: "model-x" }] } }));
  const e = editor({ frames: [], groups: [] });
  await e.settings({ provider: "anthropic", wire: "anthropic", model: "model-x", baseUrl: p.url, key: SECRET });
  assert.deepEqual(JSON.parse(await (await e.call("POST", "/api/ai/models", {})).text()).models, ["model-x"]);
  assert.equal(p.seen[0].headers["x-api-key"], SECRET);
  assert.equal(p.seen[0].headers.authorization, undefined);
  assert.ok(p.seen[0].headers["anthropic-version"]);
  await p.close();
});
