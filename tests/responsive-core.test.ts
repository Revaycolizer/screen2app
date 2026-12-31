// Responsive screens: a frame with `of` and `size: "large"` is the Large layout of a screen.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generate } from "../packages/screen2app/src/index.ts";
import { parseDesign } from "../packages/screen2app/src/core/parse.ts";
import { LARGE_FROM } from "../packages/screen2app/src/core/validate-layouts.ts";

type Doc = { frames: Record<string, unknown>[]; groups: { id: string; x: number; y: number; axis: string; items: Record<string, unknown>[] }[] };
const pantry = (): Doc => JSON.parse(readFileSync(new URL("../examples/pantry/design.json", import.meta.url), "utf8"));
const item = (id: string, kind = "button", more = {}) => ({ id, kind, label: id, icon: null, variant: "filled", ...more });

/** Pantry with a Large layout for its first screen: a top bar, one button, and a list row group of text */
export function withLarge(extra: (d: Doc) => void = () => {}): Doc {
  const d = pantry();
  d.frames.push({ id: "home-large", name: "Pantry (large)", of: "home", size: "large", x: 0, y: 1100, w: 1280, h: 800 });
  d.groups.push({ id: "g-large-bar", x: 0, y: 1100, axis: "x", items: [item("large-bar", "topAppBar", { label: "Pantry", icon: "menu" })] });
  d.groups.push({ id: "g-large-add", x: 640, y: 1300, axis: "y", items: [item("large-add", "button", { label: "Add item", action: { to: "add", transition: "slide" } })] });
  extra(d);
  return d;
}
const problems = (d: unknown) => { try { parseDesign(d); return []; } catch (e) { return String((e as Error).message).split("\n").slice(1); } };
const gen = (d: unknown) => generate(d, { target: "one" });

test("a Large layout is not a screen: same screens, same routes, parts land in it", () => {
  const base = parseDesign(pantry());
  const m = parseDesign(withLarge());
  assert.deepEqual(m.screens.map((s) => [s.id, s.route]), base.screens.map((s) => [s.id, s.route]));
  const home = m.screens[0];
  assert.equal(home.large?.w, 1280);
  assert.equal(home.large?.h, 800);
  assert.deepEqual(home.large?.nodes.map((n) => n.id), ["g-large-bar", "g-large-add"]);
  assert.deepEqual(home.nodes, base.screens[0].nodes, "the Phone layout is untouched");
  assert.ok(m.screens.slice(1).every((s) => s.large === undefined));
});

test("the rules for a Large layout", () => {
  const bad = (f: Record<string, unknown>) => problems(withLarge((d) => Object.assign(d.frames.at(-1)!, f)));
  assert.match(bad({ of: "nowhere" }).join(), /"of" names no screen "nowhere"/);
  assert.match(bad({ of: "home-large" }).join(), /unknown|names another large layout|names no screen/);
  assert.match(bad({ size: "huge" }).join(), /is not "large"/);
  assert.match(bad({ size: undefined }).join(), /needs both/);
  assert.match(bad({ w: -5 }).join(), /w must be a positive number/);
  assert.match(problems(withLarge((d) => d.frames.push({ id: "again", name: "x", of: "home", size: "large", x: 0, y: 3000 }))).join(), /already has a large layout/);
  assert.match(problems(withLarge((d) => d.groups[0].items[0].action = { to: "home-large" })).join(), /names no screen/);
  assert.deepEqual(problems(withLarge()), []);
});

test("a Large layout cannot hold validated fields yet", () => {
  const d = withLarge((x) => x.groups.push({ id: "g-lf", x: 40, y: 1400, axis: "y", items: [item("large-amt", "textField", { "x-validate": { required: true } }), item("large-go", "button")] }));
  assert.match(problems(d).join(), /x-validate on large-amt: the large layout of screen "home" cannot hold validated fields yet/);
});

test("lists of a Large layout come after every Phone list", () => {
  const d = withLarge((x) => x.groups.push({ id: "g-large-rows", x: 40, y: 1500, axis: "y", items: [item("lr-1", "listItem"), item("lr-2", "listItem")] }));
  const m = parseDesign(d);
  const ids = m.lists.map((l) => l.id);
  assert.equal(ids.at(-1), "g-large-rows");
  assert.deepEqual(ids.slice(0, -1), parseDesign(pantry()).lists.map((l) => l.id));
});

test("generated: both layouts in one screen file, Responsive shipped, Large width passed", () => {
  const { files } = gen(withLarge());
  const home = files.get("screens/HomeScreen.tsx")!;
  assert.match(home, /import \{ Responsive \} from "\.\.\/ui\/Responsive\.tsx";/);
  assert.match(home, /<Responsive\n      phone=\{\n        <Screen id="home"/);
  assert.match(home, /large=\{\n        <Screen id="home" bg="surface" width=\{1280\} height=\{800\}/);
  assert.match(home, /part="large-add"/);
  assert.match(home, /frameW=\{1280\}/);
  assert.ok(files.has("ui/Responsive.tsx"));
  assert.ok(!/<Screen [^>]*width=/.test(files.get("screens/DetailScreen.tsx")!), "other screens are as before");
});

test("generated: a design with no Large layout has no Responsive at all", () => {
  const { files } = gen(pantry());
  assert.ok(!files.has("ui/Responsive.tsx"));
  assert.ok(![...files.values()].some((t) => t.includes("Responsive")));
});

test("generated: the breakpoint in the runtime is the documented one", () => {
  const src = readFileSync(new URL("../packages/screen2app/src/targets/one/runtime/ui/Responsive.tsx", import.meta.url), "utf8");
  assert.equal(src.split(`min-width: ${LARGE_FROM}px`).length - 1, 1);
  assert.equal(src.split(`min-width:${LARGE_FROM}px`).length - 1, 1);
});

test("generated: a long Large layout splits into its own section files", () => {
  const many = Array.from({ length: 70 }, (_, i) => ({ id: `big-g${i}`, x: 10 + (i % 6) * 100, y: 1100 + Math.floor(i / 6) * 60, axis: "x", items: [item(`big-${i}`, "button")] }));
  const { files } = gen(withLarge((d) => d.groups.push(...many)));
  const names = [...files.keys()].filter((k) => k.startsWith("screens/HomeScreenLargePart"));
  assert.ok(names.length >= 2, names.join());
  assert.match(files.get("screens/HomeScreen.tsx")!, /import \{ HomeScreenLargePart1 \}/);
  assert.ok(![...files.keys()].some((k) => k.startsWith("screens/HomeScreenPart") && k.includes("Large")));
});

test("generated: a Large layout with inputs gets its own form scope", () => {
  const d = withLarge((x) => x.groups.push({ id: "g-lf", x: 40, y: 1400, axis: "y", items: [item("large-name", "textField", { label: "Name" }), item("large-send", "button", { label: "Send", action: { to: "add", transition: "slide" } })] }));
  const home = gen(d).files.get("screens/HomeScreen.tsx")!;
  assert.equal(home.split("<FormScope").length - 1, 1, "only the Large layout has inputs");
  assert.match(home, /import \{ FormScope \} from "\.\.\/ui\/Form\.tsx";/);
});
