// The editor's "Lists" choice: in the app or on the server, per screen, refused where the generator would refuse it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { generate } from "../packages/screen2app/src/index.ts";
import { listRenderOf, screenHasLists, setListRender } from "../packages/editor/src/ops/listrender.ts";
import { setRenderMode } from "../packages/editor/src/ops/render.ts";
import type { Design } from "../packages/editor/src/ops/types.ts";
import { pantry } from "./helpers/data.ts";

const d0 = () => pantry() as Design;
const files = (d: Design) => generate(d as never, { target: "one", pageSize: 2 }).files;

test("only a screen with a list is offered the choice", () => {
  assert.equal(screenHasLists(d0(), "home"), true);
  for (const id of ["detail", "add", "settings", "nowhere"]) assert.equal(screenHasLists(d0(), id), false, id);
});

test("a screen's lists go to the server and back, and the generated files follow", () => {
  assert.equal(listRenderOf(d0(), "home"), "client");
  let d = setListRender(d0(), "home", "server");
  assert.equal(listRenderOf(d, "home"), "server");
  assert.ok(files(d).has("routes/index.web.tsx") && files(d).has("lists/GHomeListRows.tsx"));
  d = setListRender(d, "home", "client");
  assert.deepEqual(JSON.parse(JSON.stringify(d)), JSON.parse(JSON.stringify(d0())), "choosing the default removes the key");
  assert.ok(!files(d).has("routes/index.web.tsx"));
});

test("a screen built in the browser is refused server lists, and a screen with server lists is refused the browser", () => {
  const spa = setRenderMode(d0(), "home", "spa");
  assert.throws(() => setListRender(spa, "home", "server"), /A server list needs the screen built ahead \(ssg\) or on the server \(ssr\), not in the browser \(spa\)/);
  const served = setListRender(d0(), "home", "server");
  assert.throws(() => setRenderMode(served, "home", "spa"), /not in the browser \(spa\)/);
  assert.throws(() => setRenderMode(served, null, "spa"), /not in the browser \(spa\)/);
  assert.equal(listRenderOf(setRenderMode(served, "home", "ssr"), "home"), "server", "the server is fine");
  assert.equal(listRenderOf(setRenderMode(served, "home", "ssg"), "home"), "server");
});

test("a bad value or a missing screen is refused and the original is untouched", () => {
  assert.throws(() => setListRender(d0(), "home", "edge" as never), /lists must be one of client, server/);
  assert.throws(() => setListRender(d0(), "nowhere", "server"), /no screen "nowhere"/);
  assert.equal(d0().frames.some((f) => "renderLists" in f), false);
});
