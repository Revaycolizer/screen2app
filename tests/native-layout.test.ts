// The Android screen frame: full width, clear of the status bar and navigation bar; web unchanged.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { copyNative } from "../packages/screen2app/src/targets/one/runtime.ts";
import { screenStyle } from "../packages/screen2app/src/targets/one/runtime/native/lib/screenStyle.ts";

const KEY = "ui/layout.tsx";
const web = readFileSync(new URL(`../packages/screen2app/src/targets/one/runtime/${KEY}`, import.meta.url), "utf8");
const override = () => copyNative().get(KEY)!;
const placeOf = (t: string) => t.slice(t.indexOf("export function Place"));

test("on the web the frame style is the fixed-width literal", () => {
  assert.deepEqual(screenStyle(true, 892, 892, "surface"), {
    position: "relative", width: "min(412px, 100%)", height: 892, margin: "0 auto",
    overflowX: "hidden", overflowY: "hidden", background: "surface",
  });
  assert.equal(screenStyle(true, 892, 1100, "surface").overflowY, "auto");
});

test("on the phone the frame is full width and padded by the system bar insets", () => {
  const s = screenStyle(false, 892, 892, "surface") as Record<string, unknown>;
  assert.equal(s.width, "100%");
  assert.ok(!JSON.stringify(s).includes("412"));
  assert.match(String(s.paddingTop), /safe-area-inset-top/);
  assert.match(String(s.paddingBottom), /safe-area-inset-bottom/);
  assert.ok(!("margin" in s));
});

test("the override keeps the part placement of the web layout up to a small bottom branch", () => {
  assert.ok(override().includes("export function Place"));
  const webLines = new Set(placeOf(web).split("\n"));
  const changed = placeOf(override()).split("\n").filter((line) => !webLines.has(line));
  assert.ok(changed.length <= 12, `${changed.length} lines differ`);
  assert.match(placeOf(override()), /ONE_PLATFORM === "web"/);
});

test("the override imports only the anchor table, the frame, the frame style and the kit", () => {
  const rel = [...override().matchAll(/from "(\.[^"]*)"/g)].map((m) => m[1]).sort();
  assert.deepEqual(rel, ["../native/anchors.ts", "../native/frame.ts", "../native/screenStyle.ts", "./kit.ts"]);
});

test("the override differs from the web layout by at most 40 lines and has at most 100", () => {
  const a = new Set(web.split("\n")), b = override().split("\n").slice(1);
  assert.ok(b.length <= 100, `${b.length} lines`);
  const changed = b.filter((line) => !a.has(line));
  assert.ok(changed.length <= 40, `${changed.length} lines differ`);
});
