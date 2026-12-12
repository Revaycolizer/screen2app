// The merge core with a toy adapter defined here (lines "id: text", indent = nesting): no target needed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeText, merge3Lines, MergeError, type Adapter, type Node } from "../packages/screen2app/src/merge/index.ts";

const toy: Adapter = {
  name: "toy",
  handles: () => true,
  parse(text) {
    const root: Node = { key: null, head: [], kids: [], tail: [] };
    const stack: { n: Node; d: number }[] = [{ n: root, d: -1 }];
    for (const l of text.split("\n")) {
      const m = /^(\s*)(\w+):/.exec(l);
      if (!m) {
        const top = stack[stack.length - 1].n;
        (top.kids.length || top === root && root.head.length && stack.length === 1 && root.kids.length ? top.tail : top.head).push(l);
        continue;
      }
      while (stack[stack.length - 1].d >= m[1].length) stack.pop();
      const n: Node = { key: m[2], head: [l], kids: [], tail: [] };
      stack[stack.length - 1].n.kids.push(n);
      stack.push({ n, d: m[1].length });
    }
    return root;
  },
  print: (n) => [...n.head, ...n.kids.map((k) => toy.print(k)), ...n.tail].join("\n"),
};
const m = (b: string, o: string, t: string) => mergeText(b, o, t, toy, "x");
const base = "a: one\nb: two\nc: three";

test("one-side change merges clean in both directions", () => {
  assert.deepEqual(m(base, "a: ONE\nb: two\nc: three", "a: one\nb: two\nc: 3"), { text: "a: ONE\nb: two\nc: 3", conflicts: 0 });
});
test("both sides the same change: once, no conflict", () => {
  assert.deepEqual(m(base, "a: X\nb: two\nc: three", "a: X\nb: two\nc: three"), { text: "a: X\nb: two\nc: three", conflicts: 0 });
});
test("both sides different change: exact conflict block", () => {
  const r = m(base, "a: one\nb: mine\nc: three", "a: one\nb: theirs\nc: three");
  assert.equal(r.text, "a: one\n<<<<<<< ours\nb: mine\n=======\nb: theirs\n>>>>>>> theirs\nc: three");
  assert.equal(r.conflicts, 1);
});
test("A2: order comes from theirs, content merged by id", () => {
  assert.equal(m(base, "a: ONE\nb: two\nc: three", "c: three\nb: two\na: one").text, "c: three\nb: two\na: ONE");
});
test("A3: a hand-added trailer stays with its part", () => {
  const r = m(base, "a: one\n  // mine\nb: two\nc: three", "z: new\na: one\nb: two\nc: three");
  assert.equal(r.text, "z: new\na: one\n  // mine\nb: two\nc: three");
});
test("added on both sides: equal once, different conflict", () => {
  assert.equal(m(base, `${base}\nd: same`, `${base}\nd: same`).conflicts, 0);
  assert.equal(m(base, `${base}\nd: mine`, `${base}\nd: theirs`).conflicts, 1);
});
test("A1: delete versus edit conflicts, untouched delete is dropped", () => {
  const r = m(base, "a: one\nb: edited\nc: three", "a: one\nc: three");
  assert.equal(r.conflicts, 1);
  assert.match(r.text, /<<<<<<< ours\nb: edited\n=======\n>>>>>>> theirs/);
  assert.equal(m(base, base, "a: one\nc: three").text, "a: one\nc: three");
});
test("nested kids merge by id", () => {
  const b = "p: card\n  x: 1\n  y: 2";
  assert.equal(m(b, "p: card\n  x: 1\n  y: mine", "p: card\n  x: theirs\n  y: 2").text, "p: card\n  x: theirs\n  y: mine");
});
test("a duplicate key throws, naming the id", () => {
  assert.throws(() => m(base, "a: 1\na: 2", base), (e) => e instanceof MergeError && /duplicate part id a in ours/.test(e.message));
});
test("merge3Lines: insert vs far edit is clean, adjacent edits conflict", () => {
  const b = ["1", "2", "3", "4", "5"];
  assert.deepEqual(merge3Lines(b, ["0", ...b], ["1", "2", "3", "4", "X"]).lines, ["0", "1", "2", "3", "4", "X"]);
  assert.equal(merge3Lines(b, ["1", "A", "3", "4", "5"], ["1", "2", "B", "4", "5"]).conflicts, 1);
});
test("one-line conflicts merge per attribute", () => {
  const r = merge3Lines(['  <B a="x y" b="1" />'], ['  <B a="x y" b="2" />'], ['  <B a="z" b="1" />']);
  assert.deepEqual(r, { lines: ['  <B a="z" b="2" />'], conflicts: 0 });
});

test("the core imports no target, React or One (node built-ins and ./ only)", async () => {
  const { readdirSync, readFileSync } = await import("node:fs");
  const dir = new URL("../packages/screen2app/src/merge/", import.meta.url);
  for (const f of readdirSync(dir)) {
    for (const [, i] of readFileSync(new URL(f, dir), "utf8").matchAll(/from "([^"]+)"/g)) assert.ok(i.startsWith("./") || i.startsWith("node:"), `${f} imports ${i}`);
  }
});
