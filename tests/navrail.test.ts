// navRail: a real component now (it was an "Unsupported" box), shipped only to designs that use it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generate } from "../packages/screen2app/src/index.ts";
import { withLarge } from "./responsive-core.test.ts";

const pantry = () => JSON.parse(readFileSync(new URL("../examples/pantry/design.json", import.meta.url), "utf8"));
const rail = { id: "rail", kind: "navRail", label: "", icon: null, variant: "filled", size2: 800, selected: 1, tabs: [{ icon: "kitchen", label: "Pantry" }, { icon: "settings", label: "Settings" }] };

test("a design with a navRail gets NavRail.tsx and draws it, not an Unsupported box", () => {
  const d = withLarge((x) => x.groups.push({ id: "g-rail", x: 0, y: 1100, axis: "y", items: [rail] }));
  const { files } = generate(d, { target: "one" });
  const home = files.get("screens/HomeScreen.tsx")!;
  assert.match(home, /import \{ NavRail \} from "\.\.\/ui\/NavRail\.tsx";/);
  assert.match(home, /<NavRail part="rail" [^>]*selected=\{1\} height=\{800\}/);
  assert.ok(files.has("ui/NavRail.tsx"));
  assert.ok(!home.includes("<Unsupported"));
});

test("a design without one is generated as before: no NavRail file", () => {
  assert.ok(!generate(pantry(), { target: "one" }).files.has("ui/NavRail.tsx"));
  assert.ok(!generate(withLarge(), { target: "one" }).files.has("ui/NavRail.tsx"));
});
