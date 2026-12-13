// Large designs: the generated anchor and field-order tables stay within the line cap.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { finalize } from "../packages/screen2app/src/core/write.ts";
import { parseDesign } from "../packages/screen2app/src/core/parse.ts";
import type { Model, Node, Part } from "../packages/screen2app/src/core/model.ts";
import { anchorSource } from "../packages/screen2app/src/targets/one/native/anchors.ts";
import { fieldOrderSource } from "../packages/screen2app/src/targets/one/native/fieldorder.ts";
import { example } from "./helpers/native.ts";
import { mkTmp } from "./helpers/tmp.ts";

const base = parseDesign(example("pantry"));
const seed = base.screens[0]!.nodes.flatMap((n) => (n.type === "group" ? n.parts : []))[0]!;
const part = (id: string, kind: string): Part => ({ ...seed, id, kind });
const group = (id: string, y: number, h: number, parts: Part[]): Node => ({ type: "group", id, axis: "x", box: { x: 0, y, w: 412, h }, parts });
const N = 150;
const ids = Array.from({ length: N }, (_, i) => `n${i}`);
const screens = (nodes: (i: number) => Node[]): Model => ({
  ...base,
  screens: ids.map((id, i) => ({ ...base.screens[0]!, id: `s${i}`, h: 892, w: 412, length: 892, nodes: nodes(i) })),
});
const navs = screens((i) => [group(`n${i}`, 812, 80, [part(`nav-${i}`, "bottomNav")])]);
const fields = screens((i) => [group(`g${i}`, 100, 56, [part(`f${i}`, "textField")])]);
const load = async (name: string, text: string) => {
  const f = join(mkTmp(join(process.env.TMPDIR ?? "/tmp", "big-")), name);
  writeFileSync(f, text);
  return (await import(f)) as Record<string, Record<string, unknown>>;
};
const lines = (t: string) => t.replace(/\n*$/, "\n").split("\n").length - 1;

test("150 anchored screens: the table fits the cap and holds every entry", async () => {
  const text = anchorSource(navs);
  assert.ok(lines(text) <= 100, `${lines(text)} lines`);
  assert.doesNotThrow(() => finalize(new Map([["native/anchors.ts", text]])));
  assert.deepEqual((await load("anchors.ts", text)).anchors, Object.fromEntries(ids.map((id) => [id, 0])));
  assert.equal(anchorSource(navs), text);
});

test("150 screens with a text field: the table fits the cap and holds every entry", async () => {
  const text = fieldOrderSource(fields);
  assert.ok(lines(text) <= 100, `${lines(text)} lines`);
  assert.doesNotThrow(() => finalize(new Map([["native/fieldorder.ts", text]])));
  const want = Object.fromEntries(ids.map((_, i) => [`f${i}`, true]));
  assert.deepEqual((await load("fieldorder.ts", text)).lastField, want);
  assert.equal(fieldOrderSource(fields), text);
});

test("a very large design still fits", () => {
  const big = { ...navs, screens: Array.from({ length: 4000 }, (_, i) => ({ ...navs.screens[0]!, id: `s${i}`, nodes: [group(`big-${i}`, 812, 80, [part("p", "bottomNav")])] })) };
  assert.ok(lines(anchorSource(big)) <= 100);
});
