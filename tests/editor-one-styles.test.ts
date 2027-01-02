import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const root = new URL("../packages/editor/", import.meta.url);

// The browser editor joins every file in client/styles (sorted); the One app lists them by hand in one/styles.ts.
test("the One app imports every editor stylesheet, in the same order", () => {
  const files = readdirSync(new URL("src/client/styles/", root)).sort();
  const listed = [...readFileSync(new URL("one/styles.ts", root), "utf8").matchAll(/import "\.\.\/src\/client\/styles\/([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(listed, files);
});
