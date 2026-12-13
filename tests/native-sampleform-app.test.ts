// A generated app's form routes: sample mode answers on the device, URL mode reaches a server.
import assert from "node:assert/strict";
import { symlinkSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { generateToDir } from "../packages/screen2app/src/index.ts";
import { root } from "./helpers/cli-io.ts";
import { example, NATIVE } from "./helpers/native.ts";
import { invalid, startProblemServer } from "./helpers/problem-server.ts";
import { mkTmp } from "./helpers/tmp.ts";

type Net = { client: { request(p: string, o: unknown): Promise<Response> }; tap: { take(k: string): Record<string, string> | null } };
type Rules = { makeValidator(f: string[], s: string): { validate(v: unknown): Promise<{ errors: Record<string, string> }> } };

async function app(name: string, extra: Record<string, unknown> = {}) {
  const out = join(mkTmp(join(process.env.TMPDIR ?? "/tmp", "sf-")), "app");
  generateToDir(example(name), out, { target: "one", pageSize: 2, extra: { native: { ...NATIVE, ...extra } } });
  symlinkSync(join(root, "node_modules"), join(out, "node_modules"));
  delete process.env.ONE_PLATFORM;
  const rules = name === "ledger" ? ((await import(join(out, "forms/validator.ts"))) as Rules) : undefined;
  return { net: (await import(join(out, "net.ts"))) as Net, rules: rules! };
}
const send = async (n: Net, path: string, values: unknown, key: string) =>
  (await n.client.request(path, { method: "POST", body: JSON.stringify(values), headers: { "content-type": "application/json", "idempotency-key": key } })).json();

test("a server rule the client accepts answers 422 with the field errors", async () => {
  const { net, rules } = await app("ledger");
  const values = { "amt-field": "2000000" };
  await assert.rejects(send(net, "/api/forms/AddAmountScreen", values, "k1"), (e: any) => e.name === "HttpError" && e.status === 422);
  const want = (await rules.makeValidator(["amt-field"], "server").validate(values)).errors;
  assert.ok("amt-field" in want);
  assert.deepEqual(net.tap.take("k1"), want);
});

test("a valid amount is stored once per key", async () => {
  const { net } = await app("ledger");
  assert.deepEqual(await send(net, "/api/forms/AddAmountScreen", { "amt-field": "12.50" }, "k2"), { ok: true, id: 1, replay: false });
  assert.equal((await send(net, "/api/forms/AddAmountScreen", { "amt-field": "12.50" }, "k2")).replay, true);
});

test("a note over its length answers 422 for that field", async () => {
  const { net } = await app("ledger");
  await assert.rejects(send(net, "/api/forms/AddDetailsScreen", { "det-note": "n".repeat(81) }, "k3"), (e: any) => e.status === 422);
  assert.ok("det-note" in net.tap.take("k3")!);
});

test("a plain form posts in sample mode", async () => {
  const { net } = await app("pantry");
  const r = await send(net, "/api/forms/AddScreen", { name: "Rice" }, "p1");
  assert.equal(r.ok, true);
});

test("URL mode: a 422 from the server keeps its field errors", async () => {
  const errors = { "amt-field": "from the server" };
  const srv = await startProblemServer({ "/api/forms/AddAmountScreen": [invalid(errors)] });
  try {
    const { net } = await app("ledger", { dataUrl: srv.url });
    await assert.rejects(send(net, "/api/forms/AddAmountScreen", { "amt-field": "1" }, "u1"), (e: any) => e.status === 422);
    assert.deepEqual(net.tap.take("u1"), errors);
  } finally { await srv.close(); }
});
