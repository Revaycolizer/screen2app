// A screen's render mode is in its route file's name; a hand edit in that file must follow the rename, not conflict.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeTrees } from "../packages/screen2app/src/merge/index.ts";
import { followRenames } from "../packages/screen2app/src/merge/renames.ts";
import { oneMerge } from "../packages/screen2app/src/targets/one/merge.ts";

const head = "// @generated\nexport { default } from \"../screens/AddScreen.tsx\";\n";
const tree = (o: Record<string, string>) => new Map(Object.entries(o));

test("the route key ignores the render-mode suffix only", () => {
  const k = oneMerge.key!;
  assert.equal(k("routes/add+ssr.tsx"), "routes/add.tsx");
  assert.equal(k("routes/index+spa.tsx"), "routes/index.tsx");
  assert.equal(k("routes/item/[id]+ssg.tsx"), "routes/item/[id].tsx");
  assert.equal(k("routes/add.tsx"), "routes/add.tsx");
  assert.equal(k("screens/Add+ssr.tsx"), "screens/Add+ssr.tsx");
});

test("a hand edit in a route file follows it when the screen's mode changes, with no conflict", () => {
  const r = mergeTrees(tree({ "routes/add.tsx": head }), tree({ "routes/add.tsx": head + "// mine\n" }), tree({ "routes/add+ssr.tsx": head }), oneMerge);
  assert.equal(r.conflicts, 0);
  assert.equal(r.files.get("routes/add+ssr.tsx"), head + "// mine\n");
  assert.ok(!r.files.has("routes/add.tsx"), "the old file is not kept");
});

test("a change to the mode back, and an unedited file, both merge cleanly", () => {
  const back = mergeTrees(tree({ "routes/add+ssr.tsx": head }), tree({ "routes/add+ssr.tsx": head + "// mine\n" }), tree({ "routes/add.tsx": head }), oneMerge);
  assert.equal(back.conflicts, 0);
  assert.equal(back.files.get("routes/add.tsx"), head + "// mine\n");
  const plain = mergeTrees(tree({ "routes/add.tsx": head }), tree({ "routes/add.tsx": head }), tree({ "routes/add+spa.tsx": head }), oneMerge);
  assert.deepEqual([plain.conflicts, [...plain.files.keys()]], [0, ["routes/add+spa.tsx"]]);
});

test("two files that could be the same one are left alone, and a target with no key changes nothing", () => {
  const b = tree({ "routes/a.tsx": "x", "routes/a+ssr.tsx": "y" });
  const [b2, o2] = followRenames(b, b, tree({ "routes/a+spa.tsx": "z" }), oneMerge.key);
  assert.deepEqual([b2, o2], [b, b]);
  const [b3] = followRenames(tree({ "routes/add.tsx": "x" }), tree({ "routes/add.tsx": "x" }), tree({ "routes/add+ssr.tsx": "x" }), undefined);
  assert.ok(b3.has("routes/add.tsx"));
});
