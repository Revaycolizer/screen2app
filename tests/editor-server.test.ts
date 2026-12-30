import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { sandbox } from "./helpers/editor-sandbox.ts";

test("GET /api/design returns the file; an unreadable file gives 422 with the reason", async () => {
  const s = sandbox();
  const ok = await s.call("GET", "/api/design");
  const j = await ok.json();
  assert.equal(ok.status, 200);
  assert.equal(j.file, "design.json");
  assert.equal(j.design.title, "Pantry");
  writeFileSync(s.file, "{ nope");
  const bad = await s.call("GET", "/api/design");
  assert.equal(bad.status, 422);
  assert.match((await bad.json()).error, /JSON|position|Expected|property/i);
});

test("PUT /api/design saves stable two-space JSON; a non-design is refused and nothing is written", async () => {
  const s = sandbox();
  const d = (await (await s.call("GET", "/api/design")).json()).design;
  d.title = "Pantry v2";
  assert.equal((await s.call("PUT", "/api/design", { design: d })).status, 200);
  const text = readFileSync(s.file, "utf8");
  assert.equal(text, JSON.stringify(d, null, 2) + "\n");
  assert.equal((await s.call("PUT", "/api/design", { design: { frames: 1 } })).status, 400);
  assert.equal(readFileSync(s.file, "utf8"), text);
});

test("the page and its assets are served; unknown paths are 404", async () => {
  const s = sandbox();
  assert.match(await (await s.call("GET", "/")).text(), /<script src="\/client.js">/);
  assert.equal(await (await s.call("GET", "/client.css")).text(), "body{}");
  assert.equal((await s.call("GET", "/nope")).status, 404);
});
