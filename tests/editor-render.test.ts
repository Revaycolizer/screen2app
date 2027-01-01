// The editor's web rendering: the app's mode and each screen's, and what they do to the generated routes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { generate } from "../packages/screen2app/src/index.ts";
import { validateDesign } from "../packages/screen2app/src/core/validate.ts";
import { appMode, MODE_WORDS, RENDER_MODES, screenMode, setRenderMode } from "../packages/editor/src/ops/render.ts";
import type { Design } from "../packages/editor/src/ops/types.ts";
import { pantry } from "./helpers/flow.ts";

const d0 = () => pantry() as unknown as Design;
const files = (d: Design) => [...generate(d as never, { target: "one", pageSize: 2 }).files.keys()].filter((k) => /^routes\/[^/]+\.tsx$/.test(k) && !k.includes("_layout")).sort();

test("a design starts built ahead, and every mode has a plain-words name and hint", () => {
  assert.equal(appMode(d0()), "ssg");
  assert.equal(screenMode(d0(), "add"), "ssg");
  for (const m of RENDER_MODES) assert.ok(MODE_WORDS[m].name && MODE_WORDS[m].hint.length > 20, m);
});

test("a screen's mode is set, read back, follows the app when unset, and cleared", () => {
  let d = setRenderMode(d0(), "add", "ssr");
  assert.equal(screenMode(d, "add"), "ssr");
  assert.equal(screenMode(d, "settings"), "ssg");
  assert.ok(files(d).includes("routes/add+ssr.tsx"));
  d = setRenderMode(d, null, "spa");
  assert.equal(d.renderMode, "spa");
  assert.equal(screenMode(d, "settings"), "spa", "a screen that sets none follows the app");
  assert.equal(screenMode(d, "add"), "ssr", "one that sets its own keeps it");
  assert.ok(validateDesign(d).ok);
  d = setRenderMode(d, "add", null);
  assert.equal(screenMode(d, "add"), "spa");
  assert.ok(files(d).includes("routes/add.tsx"));
});

test("choosing the default removes the key, so a design that asks for nothing stays as it was", () => {
  const d = setRenderMode(setRenderMode(d0(), null, "ssr"), null, "ssg");
  assert.equal(d.renderMode, undefined);
  assert.deepEqual(JSON.parse(JSON.stringify(d)), JSON.parse(JSON.stringify(d0())));
  assert.deepEqual(files(d), files(d0()));
});

test("a wrong mode or a missing screen is refused", () => {
  assert.throws(() => setRenderMode(d0(), "add", "edge" as never), /must be one of ssg, ssr, spa/);
  assert.throws(() => setRenderMode(d0(), "nowhere", "ssr"), /no screen "nowhere"/);
  assert.equal(d0().renderMode, undefined, "the original is untouched");
});
