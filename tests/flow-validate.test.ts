// Containers (frame.root): what the validator refuses, and says.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseDesign } from "../packages/screen2app/src/core/parse.ts";
import { pantry, withFlow, type Design } from "./helpers/flow.ts";

type Raw = Record<string, unknown>;
const problems = (d: unknown) => { try { parseDesign(d); return ""; } catch (e) { return (e as Error).message; } };
const kid = (root: Raw, i: number) => (root.children as Raw[])[i];
/** the message after changing one node of Home's tree */
const bad = (edit: (root: Raw, d: Design) => void) => problems(withFlow((d, root) => edit(root, d)));

test("a valid tree and the old designs pass", () => {
  assert.equal(problems(withFlow()), "");
  assert.equal(problems(pantry()), "");
});

test("a node is exactly one of box, part or group", () => {
  assert.match(bad((r) => { kid(r, 0).part = "home-bar"; }), /needs exactly one of box, part or group/);
  assert.match(bad((r) => { r.children = [{ width: 3 }]; }), /needs exactly one of/);
  assert.match(bad((r) => { kid(r, 0).group = "nope"; }), /names no group "nope"/);
  assert.match(bad((r) => { r.children = [{ part: "nope" }]; }), /names no part "nope"/);
});

test("a part is placed once, whether by group or by part", () => {
  assert.match(bad((r) => { (r.children as unknown[]).push({ group: "g-home-bar" }); }), /part "home-bar" is already placed at frames\[0\]\.root\.children\[0\]/);
  assert.match(bad((r) => { (r.children as unknown[]).push({ part: "home-fab" }); }), /already placed/);
});

test("fields have to make sense", () => {
  assert.match(bad((r) => { r.gap = -1; }), /gap must be a number from 0 to 200/);
  assert.match(bad((r) => { r.align = "middle"; }), /align must be one of start, center, end, stretch/);
  assert.match(bad((r) => { r.justify = "fill"; }), /justify must be one of/);
  assert.match(bad((r) => { r.columns = 13; }), /columns must be a whole number from 1 to 12/);
  assert.match(bad((r) => { r.wrap = "yes"; }), /wrap must be true or false/);
  assert.match(bad((r) => { kid(r, 1).width = 0; }), /width must be "fill", "hug" or a number above 0/);
  assert.match(bad((r) => { r.dir = "row"; }), /dir is "row" or "column", and can only be set under "at"/);
});

test("per-size settings use tablet and desktop only", () => {
  assert.match(bad((r) => { r.at = { phone: { gap: 1 } }; }), /"phone" is not "tablet" or "desktop"/);
  assert.match(bad((r) => { r.at = { tablet: { dir: "diagonal" } }; }), /dir is "row" or "column"/);
  assert.match(bad((r) => { kid(r, 0).at = { tablet: { dir: "row" } }; }), /dir is .* only be set under "at"/, "a group has no direction");
  assert.equal(bad((r) => { r.at = { tablet: { dir: "row", gap: 8 } }; }), "");
  assert.match(bad((r) => { kid(r, 3).show = ["watch"]; }), /show must list sizes from phone, tablet, desktop/);
  assert.match(bad((r) => { kid(r, 3).show = []; }), /show must list sizes/);
});

test("a free container needs a size and holds groups", () => {
  assert.match(bad((r) => { r.box = "free"; }), /a free container needs w above 0/);
  assert.match(bad((r) => { Object.assign(r, { box: "free", w: 412, h: 892 }); kid(r, 0).part = "home-bar"; delete kid(r, 0).group; }), /a free container holds groups/);
});

test("limits: depth, size and shape", () => {
  const deep = (n: number): Raw => (n === 0 ? { group: "g-home-bar" } : { box: "column", children: [deep(n - 1)] });
  assert.match(bad((r) => { r.children = [deep(13)]; }), /nested deeper than 12 levels/);
  assert.match(bad((r) => { r.children = Array.from({ length: 501 }, () => ({ box: "row", children: [] })); }), /more than 500 nodes/);
  assert.match(bad((r) => { r.children = "x"; }), /children must be a list/);
  assert.match(bad((r) => { kid(r, 0).children = []; }), /a part or group has no children/);
  assert.match(bad((r) => { r.box = "flex"; }), /box must be one of row, column, grid, free/);
  assert.match(problems((() => { const d = pantry(); d.frames[0].root = { group: "g-home-bar" }; return d; })()), /root: must be a box/);
});

test("breakpoints, and a root on a large layout", () => {
  const bp = (b: unknown) => problems(withFlow((d) => { d.breakpoints = b; }));
  assert.match(bp({ tablet: 600 }), /needs whole numbers tablet and desktop/);
  assert.match(bp({ tablet: 200, desktop: 900 }), /tablet is at least 320 and desktop is above tablet/);
  assert.match(bp({ tablet: 800, desktop: 800 }), /desktop is above tablet/);
  assert.equal(bp({ tablet: 480, desktop: 1100 }), "");
  const d = pantry();
  d.frames.push({ id: "home-large", name: "x", of: "home", size: "large", x: 0, y: 1100, root: { box: "column", children: [] } });
  assert.match(problems(d), /a large layout cannot have a root/);
});

test("a screen of containers has sizes, not a large layout", () => {
  const d = withFlow();
  d.frames.push({ id: "home-large", name: "x", of: "home", size: "large", x: 0, y: 1100 });
  assert.match(problems(d), /screen "home" is built from containers; it has sizes, not a large layout/);
});
