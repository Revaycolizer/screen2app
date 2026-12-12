// The One adapter: byte-exact round trip on generated output, nested parts, and the documented limit.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generate } from "../packages/screen2app/src/index.ts";
import { mergeText } from "../packages/screen2app/src/merge/index.ts";
import { oneMerge } from "../packages/screen2app/src/targets/one/merge.ts";

const root = new URL("..", import.meta.url).pathname;
const gen = (n: string) => generate(JSON.parse(readFileSync(`${root}examples/${n}/design.json`, "utf8")), { target: "one", pageSize: 2 }).files;
const m = (b: string, o: string, t: string) => mergeText(b, o, t, oneMerge, "screens/X.tsx");

for (const name of ["pantry", "trailhead"]) {
  test(`print(parse(x)) === x for every ${name} file`, () => {
    const files = gen(name);
    for (const [p, text] of files) assert.equal(oneMerge.print(oneMerge.parse(text)), text, p);
    assert.ok([...files.keys()].filter((p) => oneMerge.handles(p)).length >= 4);
  });
}

test("handles screens and lists only", () => {
  const h = oneMerge.handles;
  assert.deepEqual(["screens/A.tsx", "lists/GHomeList.tsx", "ui/Button.tsx", "nav.ts", "tests/flow.one.test.ts"].map(h), [true, true, false, false, false]);
});

const card = (label: string, extra = "") => `export default function S() {
  return (
    <Screen id="s">
      <Place id="g-a" x={1}>
        <Card part="c"
          label="${label}">
          <Text part="t1" label="hi" />${extra}
        </Card>
      </Place>
    </Screen>
  );
}
`;

test("nested: a hand-added child part in a multi-line card survives a design edit of the card", () => {
  const hand = '\n          <Text part="t-hand" label="mine" />';
  const r = m(card("Old"), card("Old", hand), card("New"));
  assert.equal(r.conflicts, 0);
  assert.equal(r.text, card("New", hand));
});

test("a part on a block's last line: edits of two different parts merge", () => {
  const r = m(card("Old"), card("Old").replace('label="hi"', 'label="hand"'), card("New"));
  assert.equal(r.conflicts, 0);
  assert.match(r.text, /label="New"/);
  assert.match(r.text, /label="hand"/);
});

const split = (x: string, y: string) => `    <Screen id="s">
      <Place id="g-a" x={1}>
        <Button part="a" label="${x}" />
        <Button
          part="b" label="${y}" />
      </Place>
    </Screen>
`;

test("known limit: part= on the second line merges as text, nothing is lost", () => {
  const r = m(split("a", "b"), split("a", "hand"), split("design", "b"));
  assert.equal(r.conflicts, 0);
  assert.match(r.text, /label="design"/);
  assert.match(r.text, /label="hand"/);
  const r2 = m(split("a", "b"), split("a", "hand"), split("a", "design"));
  assert.equal(r2.conflicts, 1);
  assert.match(r2.text, /hand[\s\S]*design/);
});
