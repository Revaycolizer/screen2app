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
const reply = (design: unknown, summary = "Added a screen.") => chat(JSON.stringify({ summary, design }));

test("asking applies a valid edit and sends the provider the rules and the design, never the key in the body", async () => {
  const next = addScreen(pantry(), "Checkout", 492).design;
  const { p, e } = await setup(() => reply(next));
  const r = await ask(e);
  const out = JSON.parse(await r.text());
  assert.equal(r.status, 200);
  assert.equal(out.summary, "Added a screen.");
  assert.equal(out.design.frames.length, 5);
  const sent = p.seen[0];
  assert.equal(sent.path, "/v1/chat/completions");
  assert.equal(sent.body.model, "m1");
  assert.equal(sent.body.messages[0].role, "system");
  assert.match(sent.body.messages[0].content, /actions|frames|groups/);
  assert.match(sent.body.messages[1].content, /add a checkout screen/);
  assert.match(sent.body.messages[1].content, /"Oat milk"/);
  assert.ok(!sent.raw.includes(SECRET), "the key is in a header only");
  await p.close();
});

test("fields the model leaves out (theme, palette, title) are kept, and fenced or chatty replies still work", async () => {
  const bare = { frames: addScreen(pantry(), "Checkout", 492).design.frames, groups: pantry().groups };
  const { p, e } = await setup(() => chat("Sure! Here you go:\n```json\n" + JSON.stringify({ summary: "ok", design: bare }) + "\n```\nAnything else?"));
  const out = JSON.parse(await (await ask(e)).text());
  assert.equal(out.design.title, "Pantry");
  assert.ok(out.design.theme && out.design.customPalette);
  assert.equal(out.design.frames.length, 5);
  await p.close();
});

test("an answer the generator rejects is sent back once with the problems, then used", async () => {
  const bad = pantry();
  bad.groups[0].items[0].kind = "hologram";
  const good = addScreen(pantry(), "Checkout", 492).design;
  const { p, e } = await setup((_r, n) => (n === 1 ? reply(bad) : reply(good)));
  const r = await ask(e);
  assert.equal(r.status, 200);
  assert.equal(p.seen.length, 2);
  const second = p.seen[1].body.messages;
  assert.equal(second.length, 4);
  assert.match(second[3].content, /unknown kind "hologram"/);
  await p.close();
});

test("two unusable answers change nothing and say why", async () => {
  const bad = pantry();
  bad.groups[0].items[0].action = { to: "nowhere" };
  const { p, e } = await setup(() => reply(bad));
  const r = await ask(e);
  const out = JSON.parse(await r.text());
  assert.equal(r.status, 422);
  assert.equal(out.design, undefined);
  assert.match(out.problems.join(" "), /names no screen/);
  assert.equal(p.seen.length, 2, "one retry, no more");
  await p.close();
});

test("not JSON at all is also refused", async () => {
  const { p, e } = await setup(() => chat("I cannot do that."));
  const r = await ask(e);
  assert.equal(r.status, 422);
  assert.match(await r.text(), /not valid JSON/);
  await p.close();
});
