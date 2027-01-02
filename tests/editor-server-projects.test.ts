import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHandler } from "../packages/editor/src/server/app.ts";
import { blankDesign } from "../packages/editor/src/ops/blank.ts";

function setup() {
  const dir = mkdtempSync(join(tmpdir(), "s2a-proj-"));
  writeFileSync(join(dir, "first.json"), JSON.stringify(blankDesign("First")));
  writeFileSync(join(dir, "notes.json"), JSON.stringify({ hello: "not a design" }));
  const handle = createHandler({ file: join(dir, "first.json"), assets: { js: "", css: "" }, aiDir: join(dir, "ai") });
  const call = async (method: string, path: string, body?: unknown) => {
    const r = await handle(new Request("http://127.0.0.1" + path, { method, headers: { "content-type": "application/json", host: "127.0.0.1" }, body: body === undefined ? undefined : JSON.stringify(body) }));
    return { status: r.status, body: await r.json() as any };
  };
  return { dir, call };
}

test("the list holds designs only, and marks the open one", async () => {
  const { call } = setup();
  const r = await call("GET", "/api/designs");
  assert.deepEqual(r.body, { files: ["first.json"], current: "first.json" });
});

test("a new project is its own file, becomes the open one, and saves go to it", async () => {
  const { dir, call } = setup();
  const r = await call("POST", "/api/designs", { title: "My Shop!" });
  assert.equal(r.status, 200);
  assert.equal(r.body.file, "my-shop.json");
  assert.equal(r.body.design.title, "My Shop!");
  assert.equal(JSON.parse(readFileSync(join(dir, "my-shop.json"), "utf8")).frames.length, 1);
  const d = { ...r.body.design, title: "My Shop 2" };
  await call("PUT", "/api/design", { design: d });
  assert.equal(JSON.parse(readFileSync(join(dir, "my-shop.json"), "utf8")).title, "My Shop 2");
  assert.equal(JSON.parse(readFileSync(join(dir, "first.json"), "utf8")).title, "First");
  assert.equal((await call("GET", "/api/design")).body.file, "my-shop.json");
  assert.equal((await call("POST", "/api/designs", { title: "My Shop!" })).body.file, "my-shop-2.json");
});

test("opening a design by name works, and anything that is not a plain design file name is refused", async () => {
  const { dir, call } = setup();
  await call("POST", "/api/designs", { title: "Other" });
  assert.equal((await call("POST", "/api/designs/open", { name: "first.json" })).body.file, "first.json");
  for (const name of ["../x.json", "/etc/passwd", "missing.json", ".last", "first.txt", 5, null]) assert.equal((await call("POST", "/api/designs/open", { name })).status, 404, String(name));
  assert.ok(!existsSync(join(dir, "..", "x.json")));
  assert.equal((await call("GET", "/api/design")).body.file, "first.json");
});
