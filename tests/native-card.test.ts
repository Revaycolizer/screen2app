// The Android card: no clip on the outer element so its shadow draws; the web card is untouched.
import assert from "node:assert/strict";
import { test } from "node:test";
import { example, withNative } from "./helpers/native.ts";

const outer = (src: string) => /<article[\s\S]*?\n {4}>/.exec(src)?.[0] ?? "";

test("native Card: the outer element keeps its shadow and does not clip", () => {
  for (const name of ["pantry", "trailhead", "ledger"]) {
    const card = withNative(example(name)).get("ui/Card.tsx")!;
    assert.match(outer(card), /boxShadow: variant === "elevated" \? shadow\.low : "none"/, name);
    assert.doesNotMatch(outer(card), /overflow/, name);
  }
});

test("native Card: the picture area still clips its own corners and the rest is the web card", () => {
  const off = withNative(example("pantry"), null).get("ui/Card.tsx")!;
  const on = withNative(example("pantry")).get("ui/Card.tsx")!;
  assert.match(on, /borderRadius: r\(14\)[^\n]*overflow: "hidden"/);
  const body = (s: string) => s.replace(/^\/\/ Android:[^\n]*\n/, "").replace(/, overflow: "hidden",\n {6}\}\}/, ",\n      }}");
  assert.equal(body(on), body(off));
});

test("web Card keeps overflow: hidden", () => {
  assert.match(outer(withNative(example("pantry"), null).get("ui/Card.tsx")!), /overflow: "hidden"/);
});
