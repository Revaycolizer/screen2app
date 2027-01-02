import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const client = (f: string) => readFileSync(new URL(`../packages/editor/src/client/${f}`, import.meta.url), "utf8");

test("on a phone the canvas does not scroll under a finger unless the Hand tool is on", () => {
  assert.match(client("touch.ts"), /TOUCH = false/, "browsers and desktop windows keep their scrolling");
  assert.match(client("touch.android.ts"), /TOUCH = true/, "the Android build is the one that locks it");
  const canvas = client("Canvas.tsx");
  assert.match(canvas, /from "\.\/touch"/, "no extension: with one, Android loads touch.ts instead of touch.android.ts");
  assert.match(canvas, /style=\{TOUCH && !hand \? LOCKED : undefined\}/);
  assert.match(canvas, /LOCKED = \{ overflow: "hidden", touchAction: "none" \}/, "set inline: the native host does not apply it from a stylesheet rule (measured on the emulator)");
});
