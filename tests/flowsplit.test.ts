// The One target splits generated flow tests so every file stays <= 100 lines (generic, deterministic).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generate } from "../packages/screen2app/src/index.ts";
import { flowFileName, splitFlow } from "../packages/screen2app/src/targets/one/flowsplit.ts";

const root = new URL("..", import.meta.url).pathname;
const pantry = () => JSON.parse(readFileSync(root + "examples/pantry/design.json", "utf8"));

/** pantry plus n extra screens, each with a button linking back to the detail screen */
function many(n: number) {
  const d = pantry();
  for (let i = 0; i < n; i++) {
    const x = 2000 + i * 492;
    d.frames.push({ id: `extra-${i}`, name: `Extra ${i}`, x, y: 0, note: "synthetic" });
    d.groups.push({ id: `g-extra-${i}`, x: x + 16, y: 100, axis: "x", items: [
      { id: `btn-extra-${i}`, kind: "button", label: `Go ${i}`, icon: null, variant: "filled", size: 180, action: { to: "detail", transition: "slide" } },
    ] });
  }
  return d;
}
const flows = (files: Map<string, string>) => [...files].filter(([p]) => /^tests\/flow(\.\d+)?\.one\.test\.ts$/.test(p));

test("flowsplit: a design with many links splits, each file <= 100 lines, run twice is byte-identical", () => {
  const a = generate(many(40), { target: "one", pageSize: 2 }).files;
  const b = generate(many(40), { target: "one", pageSize: 2 }).files;
  const fa = flows(a);
  assert.ok(fa.length >= 2, `expected a split, got ${fa.length} file(s)`);
  assert.deepEqual(fa.map(([p]) => p).sort(), fa.map((_, i) => flowFileName(i)).sort());
  for (const [p, text] of fa) {
    const n = text.split("\n").length - 1; // like wc -l: the writer ends files with a newline
    assert.ok(n <= 100, `${p} has ${n} lines`);
    assert.equal(text, b.get(p), p);
    assert.match(text, /import \{ expect, open, test \} from "one\/test";/);
  }
  const all = fa.map(([, t]) => t).join("\n");
  for (let i = 0; i < 40; i++) assert.ok(all.includes(`screen Extra ${i} `), `Extra ${i} kept`);
  assert.equal((all.match(/^test\(/gm) ?? []).length, fa.map(([, t]) => (t.match(/^test\(/gm) ?? []).length).reduce((x, y) => x + y));
});

test("flowsplit: a small design stays one file with unchanged text", () => {
  const text = ["// head", "import x;", "", "const run = 1;", "", "test(\"a\", () => {", "});"].join("\n");
  assert.deepEqual(splitFlow(text), [text]);
  const files = flows(generate(pantry(), { target: "one", pageSize: 2 }).files);
  assert.deepEqual(files.map(([p]) => p), ["tests/flow.one.test.ts"]);
});

test("flowsplit: splitting keeps blocks whole and in order", () => {
  const blocks = Array.from({ length: 9 }, (_, i) => ["", `test("t${i}", () => {`, "  a();", "});"]);
  const text = ["// head", "", "const run = 1;", ...blocks.flat()].join("\n");
  const parts = splitFlow(text, 12);
  assert.ok(parts.length > 1);
  assert.ok(parts.every((p) => p.split("\n").length <= 12 && p.startsWith("// head\n\nconst run = 1;")));
  assert.deepEqual(parts.join("\n").match(/t\d/g), blocks.map((_, i) => `t${i}`));
});
