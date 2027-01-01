// Android and Linux builds draw a screen of containers: the same tree and stylesheet, and a frame that clears the status bar.
import { test } from "node:test";
import assert from "node:assert/strict";
import { generate } from "../packages/screen2app/src/index.ts";
import { pantry, withFlow } from "./helpers/flow.ts";
import { NATIVE } from "./helpers/native.ts";

const web = (d: unknown) => generate(d, { target: "one" }).files;
const native = (d: unknown) => generate(d, { target: "one", extra: { native: NATIVE } }).files;

test("containers are generated for Android with the same screen files as the web", () => {
  const w = web(withFlow()), n = native(withFlow());
  for (const f of ["screens/HomeScreen.tsx", "screens/HomeScreen.css"]) assert.equal(n.get(f), w.get(f), f);
  assert.ok(n.has("ui/FlowScreen.tsx"));
});

test("the Android frame clears the system bar and is otherwise the web frame", () => {
  const w = web(withFlow()).get("ui/FlowScreen.tsx")!, n = native(withFlow()).get("ui/FlowScreen.tsx")!;
  assert.match(n, /paddingTop: "env\(safe-area-inset-top\)"/);
  assert.ok(!w.includes("safe-area-inset"), "the web frame is unchanged");
  const strip = (t: string) => t.replace(/^\/\/.*\n/gm, "").replace(' paddingTop: "env(safe-area-inset-top)",', "");
  assert.equal(strip(n), strip(w), "that is the only difference");
});

test("an Android design without containers gets no FlowScreen and is generated as before", () => {
  const n = native(pantry());
  assert.ok(!n.has("ui/FlowScreen.tsx"));
  assert.ok(![...n.values()].some((t) => t.includes("FlowScreen")));
});
