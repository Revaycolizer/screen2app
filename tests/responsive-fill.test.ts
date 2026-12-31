// A Large layout fills the window in the generated app, and a floating button keeps its distance from the bottom edge.
import { test } from "node:test";
import assert from "node:assert/strict";
import { generate } from "../packages/screen2app/src/index.ts";
import { item, withLarge } from "./helpers/large.ts";

const gen = (d: unknown) => generate(d, { target: "one" });

test("generated: a Large layout fills the window; a floating button keeps its distance from the bottom", () => {
  const d = withLarge((x) => x.groups.push({ id: "g-lfab", x: 1180, y: 1800, axis: "x", items: [item("large-fab", "fab", { icon: "add", action: { to: "add", transition: "slide" } })] }));
  const home = gen(d).files.get("screens/HomeScreen.tsx")!;
  const [phone, large] = home.split("large={");
  assert.match(large, /<Screen [^>]*width=\{1280\}[^>]* fill>/);
  assert.doesNotMatch(phone, / fill>| bottom=\{/, "the phone layout is as before");
  assert.match(large, /<Place id="g-lfab" [^>]*bottom=\{\d+\}/);
});

