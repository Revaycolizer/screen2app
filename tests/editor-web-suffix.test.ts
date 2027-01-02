import { test } from "node:test";
import assert from "node:assert/strict";
import { buildAssets } from "../packages/editor/src/server/bundle.ts";

// The browser editor is bundled by Bun, which does not know One's `.web.ts` suffix: the plugin must pick the web files.
test("the editor bundle uses the web files, not the native ones", { skip: typeof Bun === "undefined" && "needs Bun" }, async () => {
  const { js } = await buildAssets();
  assert.ok(!js.includes("127.0.0.1:4860"), "the native server address is in the browser bundle");
  assert.ok(js.includes("matchMedia"), "the narrow-window check (useCompact, imported without an extension) is not the web one");
  assert.ok(!js.includes("one/values"), "One's native window values are in the browser bundle");
  assert.ok(js.includes("dataTransfer"), "tree drag and drop is missing from the browser bundle");
  assert.ok(!js.includes("Material Symbols Outlined"), "the window's icon font name is in the browser bundle");
  assert.ok(js.includes('rel:"stylesheet"'), "the font links are missing from the browser bundle");
});
