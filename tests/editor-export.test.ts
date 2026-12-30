import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { generate } from "../packages/screen2app/src/index.ts";
import { readTree } from "../packages/screen2app/src/merge/index.ts";
import { MARKER } from "../packages/screen2app/src/core/write.ts";
import { sandbox } from "./helpers/editor-sandbox.ts";

const design = (s: ReturnType<typeof sandbox>) => JSON.parse(readFileSync(s.file, "utf8"));
const exportIt = async (s: ReturnType<typeof sandbox>, options: object, d?: unknown) =>
  (await s.call("POST", "/api/export", { ...(d ? { design: d } : {}), options }));

test("export writes exactly the files the generator makes for the same design and options, plus the marker and .base", async () => {
  const s = sandbox();
  const r = await exportIt(s, { name: "pantry-app" });
  const j = await r.json();
  assert.equal(r.status, 200);
  assert.deepEqual([j.mode, j.conflicts], ["created", []]);
  const want = generate(design(s), { target: "one" }).files;
  const got = readTree(join(s.dir, "pantry-app"));
  got.delete(MARKER);
  assert.deepEqual([...got].sort(), [...want].sort());
  assert.equal(readFileSync(join(s.dir, "pantry-app", MARKER), "utf8").length > 0, true);
  assert.deepEqual([...readTree(join(s.dir, "pantry-app.base"))].sort(), [...readTree(join(s.dir, "pantry-app"))].sort());
});

test("font options reach the generated app the way the CLI flags do", async () => {
  const s = sandbox();
  const o = { name: "f", fontCss: "https://fonts.example/css?family=X", iconFontCss: "https://fonts.example/icons", iconFontFamily: "Icons" };
  assert.equal((await exportIt(s, o)).status, 200);
  const want = generate(design(s), { target: "one", fontCss: o.fontCss, iconFontCss: o.iconFontCss, iconFontFamily: o.iconFontFamily }).files;
  for (const [p, body] of want) assert.equal(readFileSync(join(s.dir, "f", p), "utf8"), body, p);
});

test("a design the generator rejects gives 422 with readable problems and writes nothing", async () => {
  const s = sandbox();
  const d = design(s);
  d.groups[0].items[0].kind = "unicorn";
  const r = await exportIt(s, { name: "bad" }, d);
  assert.equal(r.status, 422);
  assert.ok((await r.json()).problems.length >= 1);
  assert.equal(existsSync(join(s.dir, "bad")), false);
});

test("the folder name is checked, and a folder this tool did not make is never replaced", async () => {
  const s = sandbox();
  for (const name of ["../x", "a/b", "", ".", "x".repeat(61)]) assert.equal((await exportIt(s, { name })).status, 422, name);
  writeFileSync(join(s.dir, "keep.txt"), "mine");
  assert.equal((await exportIt(s, { name: "." })).status, 422);
  assert.equal(readFileSync(join(s.dir, "keep.txt"), "utf8"), "mine");
});
