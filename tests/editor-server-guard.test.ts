import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { request } from "node:http";
import { listen } from "../packages/editor/src/server/listen.ts";
import { createHandler } from "../packages/editor/src/server/app.ts";
import { sandbox } from "./helpers/editor-sandbox.ts";

test("requests for another host, from another origin, or not as JSON are refused", async () => {
  const s = sandbox();
  assert.equal((await s.call("GET", "/api/design", undefined, { host: "evil.example:4000" })).status, 403);
  assert.equal((await s.call("GET", "/api/design", undefined, { origin: "http://evil.example" })).status, 403);
  assert.equal((await s.call("PUT", "/api/design", { design: {} }, { origin: "http://evil.example" })).status, 403);
  const plain = await s.call("PUT", "/api/design", undefined, { "content-type": "text/plain" });
  assert.equal(plain.status, 415);
  assert.equal((await s.call("GET", "/api/design", undefined, { origin: "http://127.0.0.1:4000" })).status, 200);
});

test("listen serves the handler over real HTTP on 127.0.0.1 only", async () => {
  const s = sandbox();
  const { server, url } = await listen(createHandler({ file: s.file, assets: { js: "", css: "" } }));
  try {
    assert.match(url, /^http:\/\/127\.0\.0\.1:\d+\/$/);
    const r = await fetch(url + "api/design");
    assert.equal(r.status, 200);
    assert.equal((await r.json()).design.title, "Pantry");
    const put = await fetch(url + "api/design", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ design: JSON.parse(readFileSync(s.file, "utf8")) }) });
    assert.equal(put.status, 200);
    const addr = server.address() as { address: string };
    assert.equal(addr.address, "127.0.0.1");
    const status = await new Promise<number>((res, rej) => request({ host: "127.0.0.1", port: new URL(url).port, path: "/api/design", headers: { host: "evil.example" } }, (m) => res(m.statusCode ?? 0)).on("error", rej).end());
    assert.equal(status, 403);
  } finally {
    server.close();
    server.closeAllConnections();
  }
});
