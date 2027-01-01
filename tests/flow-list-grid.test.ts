// A generated list inside a screen of containers is a grid whose columns and gap change with the window.
import { test } from "node:test";
import assert from "node:assert/strict";
import { generate } from "../packages/screen2app/src/index.ts";
import { gridCss } from "../packages/screen2app/src/targets/one/flowcss.ts";
import { DEFAULT_BREAKPOINTS, type Flow } from "../packages/screen2app/src/core/flow-model.ts";
import { pantry, withFlow } from "./helpers/flow.ts";
import { NATIVE } from "./helpers/native.ts";

type Raw = Record<string, unknown>;
const find = (n: Raw, g: string): Raw | null => (n.group === g ? n : ((n.children ?? []) as Raw[]).map((c) => find(c, g)).find(Boolean) ?? null);
const listLeaf = (r: Raw) => find(r, "g-home-list")!;
const withCols = () => withFlow((_x, r) => { Object.assign(listLeaf(r), { columns: 1, gap: 4, at: { tablet: { columns: 2 }, desktop: { columns: 3, gap: 20 } } }); });
const gen = (d: unknown, native = false) => generate(d, { target: "one", ...(native ? { extra: { native: NATIVE } } : {}) }).files;
const leaf = (at: Flow["at"], props: Flow["props"]) => ({ type: "leaf", id: "x", props, at, show: null, node: {} }) as unknown as Flow;

test("the grid rules: the design's columns until the tree sets one, then Tablet and Desktop changes only", () => {
  assert.deepEqual(gridCss("c", leaf({}, {}), DEFAULT_BREAKPOINTS, 1), ["`.c-grid { display: grid; grid-template-columns: repeat(1, minmax(0, 1fr)); gap: 3px; }`".slice(1, -1)]);
  const css = gridCss("c", leaf({ tablet: { columns: 2 }, desktop: { columns: 3, gap: 20 } }, { columns: 1, gap: 4 }), DEFAULT_BREAKPOINTS, 5);
  assert.equal(css.length, 3);
  assert.match(css[0], /\.c-grid \{ display: grid; grid-template-columns: repeat\(1, minmax\(0, 1fr\)\); gap: 4px; \}/);
  assert.match(css[1], /@media \(min-width: 600px\) \{ \.c-grid \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\); \} \}/);
  assert.match(css[2], /@media \(min-width: 1024px\) \{ \.c-grid \{ grid-template-columns: repeat\(3, minmax\(0, 1fr\)\); gap: 20px; \} \}/);
});

test("the screen's stylesheet carries the list's grid and the list is given its class", () => {
  const f = gen(withCols());
  const css = f.get("screens/HomeScreen.css")!, home = f.get("screens/HomeScreen.tsx")!;
  assert.match(css, /\.home-screen-g-home-list-grid \{ display: grid; grid-template-columns: repeat\(1, minmax\(0, 1fr\)\); gap: 4px; \}/);
  assert.match(css, /@media \(min-width: 600px\) \{ \.home-screen-g-home-list-grid \{ grid-template-columns: repeat\(2/);
  assert.match(home, /<GHomeList go=\{go\} gridClass="home-screen-g-home-list-grid" \/>/);
  const list = f.get("lists/GHomeList.tsx")!;
  assert.match(list, /\{ go, gridClass \}: \{ go: \(to: string, t\?: string\) => void; gridClass\?: string \}/);
  assert.match(list, /columns=\{1\} gridClass=\{gridClass\} text=/);
  assert.match(f.get("ui/Feed.tsx")!, /className=\{gridClass\} style=\{gridClass \? \{ display: "grid" \}/);
});

test("Android gets the same list file and stylesheet", () => {
  const w = gen(withCols()), n = gen(withCols(), true);
  for (const k of ["lists/GHomeList.tsx", "screens/HomeScreen.css", "screens/HomeScreen.tsx"]) assert.equal(n.get(k), w.get(k), k);
});

test("a list that sets no columns keeps the design's, and a design without containers has no gridClass anywhere", () => {
  const plain = gen(withFlow());
  assert.match(plain.get("screens/HomeScreen.css")!, /-grid \{ display: grid; grid-template-columns: repeat\(1, /);
  const old = gen(pantry());
  assert.ok(![...old.entries()].some(([k, v]) => k !== "ui/Feed.tsx" && v.includes("gridClass")), "no list file or screen mentions it");
});

test("columns on a group that is not a generated list are not written", () => {
  const d = withFlow((_x, r) => { Object.assign(find(r, "g-home-tabs")!, { columns: 4 }); });
  assert.ok(![...gen(d).values()].some((v) => v.includes("repeat(4,")));
});
