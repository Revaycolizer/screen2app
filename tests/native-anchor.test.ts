// Bottom anchoring: which parts sit against the frame bottom, the table, and the screen fill.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { parseDesign } from "../packages/screen2app/src/index.ts";
import type { Node, Screen } from "../packages/screen2app/src/core/model.ts";
import { anchorSource, bandHeight, bottomAnchors, edgeTolerance } from "../packages/screen2app/src/targets/one/native/anchors.ts";
import { bottomFor, fillHeight, placeStyle, screenStyle } from "../packages/screen2app/src/targets/one/runtime/native/lib/screenStyle.ts";
import { example, withNative } from "./helpers/native.ts";
import { mkTmp } from "./helpers/tmp.ts";

const model = (n: string) => parseDesign(example(n));
const table = (n: string) => Object.fromEntries(model(n).screens.map((s) => [s.id, bottomAnchors(s)]));
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);
const grp = (id: string, kind: string, y: number, h: number, o: object = {}, w = 412): Node =>
  ({ type: "group", id, axis: "x", box: { x: 0, y, w, h }, parts: [{ id: "p", kind, radiusTop: null, radiusBottom: null, ...o }] }) as never;
const scr = (...nodes: Node[]): Screen => ({ id: "s", h: 892, w: 412, length: 892, nodes }) as never;
const sheet = { radiusTop: 28, radiusBottom: 0 };
test("the three examples anchor exactly the bottom parts", () => {
  const nav = { "g-home-fab": 136, "g-home-nav": 0 }, sh = (p: string) => ({ [p]: 104, [`${p}-title`]: 326, [`${p}-body`]: 289, [`${p}-btn`]: 196 });
  const sets = {
    ledger: { home: nav, categories: { "g-cat-nav": 0 }, "search-error": { "g-err-snack": 144 }, "add-invalid": { "g-inv-snack": 144 }, settings: { "g-set-nav": 0 }, "settings-sheet": { "g-sh-sheet": 104, "g-sh-title": 326, "g-sh-body": 289, "g-sh-btn": 196 } },
    pantry: { home: nav, settings: { ...sh("g-set-sheet"), "g-set-nav": 0 } },
    trailhead: { explore: { "tg-efab": 136, "tg-nav": 0 }, record: { "rg-nav": 0 } },
  } as Record<string, Record<string, object>>;
  for (const [n, want] of Object.entries(sets)) {
    const got = table(n);
    for (const id of Object.keys(got)) assert.deepEqual(got[id], want[id] ?? {}, `${n}/${id}`);
    for (const id of Object.keys(want)) assert.ok(id in got, `${n}/${id} exists`);
  }
});
test("a scrolling screen anchors nothing", () => {
  const detail = model("trailhead").screens.find((s) => s.id === "trail-detail")!;
  assert.equal(detail.length, 1100);
  assert.deepEqual([bottomAnchors(detail), bottomAnchors({ ...detail, length: 892 })], [{}, {}]);
});
test("tolerances: edge distance, bar band, outside the frame, lists, dialogs, tall parts", () => {
  assert.deepEqual([bandHeight, edgeTolerance], [160, 8]);
  const cases: [Node[], object][] = [
    [[grp("a", "chip", 800, 84)], { a: 8 }], [[grp("a", "chip", 799, 84)], {}],
    [[grp("a", "fab", 676, 56)], { a: 160 }], [[grp("a", "fab", 675, 56)], {}],
    [[grp("a", "chip", 893, 0), grp("b", "snackbar", 893, 10)], {}], [[{ type: "list", id: "l", box: { x: 0, y: 700, w: 412, h: 192 } } as Node], {}], [[grp("a", "dialog", 600, 180)], {}],
    [[grp("a", "box", 104, 788)], {}], [[grp("a", "box", 0, 892)], {}], [[grp("a", "box", 732, 160)], { a: 0 }],
  ];
  for (const [nodes, want] of cases) assert.deepEqual(bottomAnchors(scr(...nodes)), want, JSON.stringify(nodes[0]));
});
test("sheet and riders", () => {
  const s = (o: object, w = 412) => grp("s", "box", 500, 288, o, w), t = (y: number) => grp("t", "text", y, 30);
  assert.deepEqual([bottomAnchors(scr(s(sheet))), bottomAnchors(scr(s({ radiusTop: 0, radiusBottom: 0 }))), bottomAnchors(scr(s(sheet, 300)))], [{ s: 104 }, {}, {}]);
  assert.deepEqual(bottomAnchors(scr(s(sheet), t(536))), { s: 104, t: 326 });
  assert.deepEqual(bottomAnchors(scr(s(sheet), t(490))), { s: 104 });
});
test("anchorSource is a plain table", async () => {
  const load = async (text: string) => {
    const f = join(mkTmp(join(process.env.TMPDIR ?? "/tmp", "anc-")), "anchors.ts");
    writeFileSync(f, text);
    const m = await import(f);
    return m.anchors ?? m.default;
  };
  const m = model("ledger"), text = anchorSource(m);
  assert.ok(!/^\s*import\b/m.test(text) && /^\/\//.test(text) && text.split("\n").length <= 100);
  assert.equal(anchorSource(m), text);
  assert.deepEqual(await load(text), Object.assign({}, ...Object.values(table("ledger"))));
  assert.deepEqual(await load(anchorSource({ ...m, screens: [] })), {});
});
test("flag off has no table, flag on has it, screens are unchanged", () => {
  for (const n of ["ledger", "pantry", "trailhead"]) {
    const off = withNative(example(n), null), on = withNative(example(n));
    assert.deepEqual([off.has("native/anchors.ts"), on.has("native/anchors.ts")], [false, true]);
    const screens = [...off.keys()].filter((k) => /^screens\/.+\.tsx$/.test(k));
    assert.ok(screens.length > 0);
    for (const k of screens) assert.equal(on.get(k), off.get(k), `${n}: ${k}`);
  }
});
test("fill", () => {
  near(fillHeight({ length: 892, height: 892, windowH: 997.33, insetTop: 53 }), 944.33);
  assert.deepEqual([fillHeight({ length: 1100, height: 892, windowH: 997.33, insetTop: 53 }), fillHeight({ length: 892, height: 892, windowH: 700, insetTop: 53 })], [1100, 892]);
});
test("bottomFor shifts every part by the same extra inset", () => {
  assert.deepEqual([[0, 24], [0, 48], [104, 48], [136, 48], [136, 24], [0, 0]].map(([d, i]) => bottomFor(d, i)), [0, 24, 128, 160, 136, 0]);
});
test("placeStyle", () => {
  const got = [placeStyle(true, 788, 0, 24), placeStyle(false, 788, undefined, 24), placeStyle(false, 788, 0, 24), placeStyle(false, 788, 104, 48)];
  assert.deepEqual(got, [{ top: 788 }, { top: 788 }, { bottom: 0 }, { bottom: 128 }]);
});
test("screen style on the phone fills the window", () => {
  const fill = { windowH: 997.33, insetTop: 53 }, pick = (l: number) => screenStyle(false, 892, l, "s", fill) as Record<string, unknown>;
  assert.deepEqual([pick(892).minHeight, pick(892).paddingBottom, pick(1100).paddingBottom], [997.33, 0, "env(safe-area-inset-bottom)"]);
  const hid = { overflowX: "hidden", overflowY: "hidden", background: "s" };
  assert.deepEqual(screenStyle(false, 892, 892, "s"), { position: "relative", width: "100%", minHeight: 892, paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)", ...hid });
  assert.deepEqual(screenStyle(true, 892, 892, "s", fill), { position: "relative", width: "min(412px, 100%)", height: 892, margin: "0 auto", ...hid });
});
test("simulated tall phone: bars move to the bottom, top parts stay", () => {
  const inner = fillHeight({ length: 892, height: 892, windowH: 997.33, insetTop: 53 }), t = table("ledger").home;
  const top = (d: number, h: number) => 53 + inner - bottomFor(d, 24) - h;
  near(top(t["g-home-nav"], 104), 893.33);
  near(top(t["g-home-fab"], 56), 805.33);
  near(53 + 152, 205);
});
