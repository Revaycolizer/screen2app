import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chat, editor, fake } from "./ai-fake.ts";
import { addScreen } from "../packages/editor/src/ops/screens.ts";
import type { Design } from "../packages/editor/src/ops/types.ts";

const SECRET = "sk-test-0123456789abcdef-SECRET";
const pantry = (): Design => JSON.parse(readFileSync(new URL("../examples/pantry/design.json", import.meta.url), "utf8"));
const ask = (e: ReturnType<typeof editor>, request = "add a checkout screen", design = pantry()) => e.call("POST", "/api/ai/ask", { request, design });
const setup = async (answer: Parameters<typeof fake>[0], wire = "openai") => {
  const p = await fake(answer);
  const e = editor(pantry());
  await e.settings({ provider: "custom", wire, model: "m1", baseUrl: p.url, key: SECRET });
  return { p, e };
};

test("the Anthropic format puts the rules in `system` and reads text blocks", async () => {
  const next = addScreen(pantry(), "Checkout", 492).design;
  const { p, e } = await setup(() => ({ json: { content: [{ type: "text", text: JSON.stringify({ summary: "ok", design: next }) }] } }), "anthropic");
  const r = await ask(e);
  assert.equal(r.status, 200);
  assert.equal(p.seen[0].path, "/v1/messages");
  assert.equal(typeof p.seen[0].body.system, "string");
  assert.ok(p.seen[0].body.max_tokens > 1000);
  assert.equal(p.seen[0].body.messages[0].role, "user");
  await p.close();
});

test("asking needs settings and a request", async () => {
  const e = editor(pantry());
  assert.equal((await ask(e)).status, 409);
  const { p, e: e2 } = await setup(() => chat("{}"));
  assert.equal((await ask(e2, "   ")).status, 400);
  assert.equal((await ask(e2, "x".repeat(4001))).status, 400);
  assert.equal((await e2.call("POST", "/api/ai/ask", { request: "hi", design: { nope: 1 } })).status, 400);
  assert.equal(p.seen.length, 0);
  await p.close();
});
