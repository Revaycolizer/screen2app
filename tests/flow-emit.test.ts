// A screen built from containers is exported as one component and one stylesheet.
import { test } from "node:test";
import assert from "node:assert/strict";
import { generate } from "../packages/screen2app/src/index.ts";
import { pantry, withFlow } from "./helpers/flow.ts";
import { NATIVE } from "./helpers/native.ts";

const gen = (d: unknown) => generate(d, { target: "one" }).files;
const lines = (s: string) => s.split("\n").length;

test("Home is one component with one tree, each part once, plus its stylesheet", () => {
  const f = gen(withFlow());
  const home = f.get("screens/HomeScreen.tsx")!;
  assert.match(home, /import "\.\/HomeScreen\.css";/);
  assert.match(home, /<FlowScreen id="home" bg="surface" label="Pantry">/);
  for (const id of ["home-bar", "home-tabs", "home-fab", "nav-0"]) assert.equal(home.split(`part="${id}"`).length - 1, 1, id);
  assert.match(home, /<GHomeList go=\{go\} \/>/, "the list is still the generated list");
  assert.ok(!home.includes("<Screen ") && !home.includes("<Place ") && !home.includes("Responsive"));
  assert.ok(f.has("screens/HomeScreen.css") && f.has("ui/FlowScreen.tsx"));
});

test("only designs with containers get FlowScreen; old designs are generated as before", () => {
  const old = gen(pantry());
  assert.ok(!old.has("ui/FlowScreen.tsx") && !old.has("screens/HomeScreen.css"));
  assert.ok(![...old.values()].some((t) => t.includes("FlowScreen")));
  assert.ok(gen(withFlow()).get("screens/DetailScreen.tsx") === old.get("screens/DetailScreen.tsx"), "other screens are untouched");
});

test("the Android build refuses containers until it can draw them", () => {
  assert.throws(() => generate(withFlow(), { target: "one", extra: { native: NATIVE } }), /cannot generate yet/);
});

test("a form on a screen of containers is still a form", () => {
  const d = pantry();
  d.frames.find((f) => f.id === "add")!.root = { box: "column", pad: 16, children: d.groups.filter((g) => g.y >= 0 && g.x >= 984 && g.x < 1396).map((g) => ({ group: g.id })) };
  const add = gen(d).get("screens/AddScreen.tsx")!;
  assert.match(add, /<FormScope|<ValidatedForm/);
  assert.match(add, /<FlowScreen id="add"/);
});

test("a long screen splits into section files, every generated file within 100 lines", () => {
  const d = withFlow((x, root) => {
    for (let i = 0; i < 40; i++) {
      x.groups.push({ id: `g-more-${i}`, x: 0, y: 3000 + i * 60, axis: "x", items: [{ id: `more-${i}`, kind: "button", label: `More ${i}`, icon: null, variant: "filled" }] });
      (root.children as unknown[]).push({ box: "row", gap: 8, children: [{ group: `g-more-${i}` }] });
    }
  });
  const f = gen(d);
  const parts = [...f.keys()].filter((k) => /^screens\/HomeScreenPart\d+\.tsx$/.test(k));
  assert.ok(parts.length >= 2, parts.join());
  for (const k of parts) assert.ok(f.has(k.replace(".tsx", ".css")), k);
  for (const [k, v] of f) if (k.startsWith("screens/Home")) assert.ok(lines(v) <= 100, `${k} has ${lines(v)} lines`);
  const all = [...f].filter(([k]) => k.startsWith("screens/Home")).map(([, v]) => v).join("\n");
  for (let i = 0; i < 40; i++) assert.equal(all.split(`part="more-${i}"`).length - 1, 1, `more-${i}`);
});
