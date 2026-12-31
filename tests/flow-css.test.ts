// The CSS of a container tree: Phone first, then only what changes at Tablet and Desktop.
import { test } from "node:test";
import assert from "node:assert/strict";
import { generate } from "../packages/screen2app/src/index.ts";
import { withFlow } from "./helpers/flow.ts";

const css = (d: unknown) => generate(d, { target: "one" }).files.get("screens/HomeScreen.css")!;
const rule = (c: string, cls: string) => c.split("\n").filter((l) => l.includes(`.home-screen-${cls} `));

test("the default breakpoints, and a custom pair", () => {
  assert.ok(css(withFlow()).includes("@media (min-width: 1024px)"));
  const c = css(withFlow((d) => { d.breakpoints = { tablet: 700, desktop: 1200 }; }));
  assert.ok(c.includes("@media (min-width: 1200px)") && !c.includes("1024px"));
});

test("a row, with a different gap on Desktop", () => {
  const [base, big] = rule(css(withFlow()), "box4");
  assert.match(base, /display: flex; box-sizing: border-box; flex-direction: row; gap: 24px;/);
  assert.match(big, /@media \(min-width: 1024px\) \{ \.home-screen-box4 \{ gap: 48px; \} \}/);
});

test("hidden at a size is display none there and the node's own display elsewhere", () => {
  const [base, up] = rule(css(withFlow()), "g-home-nav");
  assert.match(base, /display: flex;/);
  assert.match(up, /@media \(min-width: 600px\) \{ \.home-screen-g-home-nav \{ display: none; \} \}/);
  const fab = rule(css(withFlow()), "g-home-fab");
  assert.equal(fab.length, 2, "visible on phone and tablet, hidden on desktop");
  assert.match(fab[1], /min-width: 1024px.*display: none/);
});

test("width: fill, a number, hug; a leaf with no width stretches or hugs by itself", () => {
  const c = css(withFlow((_d, r) => { (r.children as Record<string, unknown>[])[0].width = 320; (r.children as Record<string, unknown>[])[1].width = "hug"; }));
  assert.match(rule(c, "g-home-bar")[0], /width: 320px; max-width: 100%;/);
  assert.match(rule(c, "g-home-tabs")[0], /width: auto;/);
  assert.doesNotMatch(rule(css(withFlow()), "g-home-fab")[0], /width:/);
  assert.match(rule(css(withFlow()), "g-home-list")[0], /width: 100%; min-width: 0;/);
});

test("grid columns, direction per size, alignment, wrap, padding, a maximum width", () => {
  const c = css(withFlow((_d, r) => {
    Object.assign(r, { box: "grid", columns: 1, pad: 8, align: "center", justify: "between", maxWidth: 900, at: { tablet: { columns: 2 }, desktop: { columns: 3, pad: 24 } } });
    Object.assign((r.children as Record<string, unknown>[])[2], { wrap: true, at: { tablet: { dir: "column" } } });
  }));
  const root = rule(c, "box1");
  assert.match(root[0], /display: grid; box-sizing: border-box; flex-grow: 1; width: 100%; min-width: 0; max-width: 900px; margin-left: auto; margin-right: auto; grid-template-columns: repeat\(1, minmax\(0, 1fr\)\); padding: 8px; align-items: center; justify-content: space-between;/);
  assert.match(root[1], /min-width: 600px.*repeat\(2,/);
  assert.match(root[2], /min-width: 1024px.*repeat\(3,.*padding: 24px/);
  const row = rule(c, "box4");
  assert.match(row[0], /flex-wrap: wrap/);
  assert.match(row.join("\n"), /min-width: 600px\) \{ \.home-screen-box4 \{ flex-direction: column;/);
});

test("the root grows to the window; a rail keeps its width; a free container keeps the absolute layout", () => {
  assert.match(rule(css(withFlow()), "box1")[0], /flex-grow: 1/);
  const d = withFlow((x, r) => {
    x.groups.push({ id: "g-r", x: 0, y: 900, axis: "y", items: [{ id: "rail-1", kind: "navRail", label: "", icon: null, variant: "filled", tabs: [{ icon: "kitchen", label: "A" }], size2: 800 }] });
    (r.children as unknown[]).unshift({ group: "g-r" });
  });
  assert.match(rule(css(d), "g-r")[0], /width: 96px; flex-shrink: 0;/);
  const free = withFlow((_x, r) => { r.children = [{ box: "free", w: 412, h: 300, children: [{ group: "g-home-bar" }, { group: "g-home-tabs" }] }]; });
  const f = generate(free, { target: "one" }).files;
  assert.match(f.get("screens/HomeScreen.tsx")!, /<Place id="g-home-bar" frameW=\{412\}/);
  assert.match(rule(f.get("screens/HomeScreen.css")!, "box2")[0], /box-sizing: border-box; position: relative; width: 412px; max-width: 100%; height: 300px;/);
});
