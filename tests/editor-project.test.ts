import { test } from "node:test";
import assert from "node:assert/strict";
import { generate } from "../packages/screen2app/src/generate.ts";
import { cleanTitle, fileStem, setTitle, TITLE_MAX } from "../packages/editor/src/ops/project.ts";
import { blankDesign } from "../packages/editor/src/ops/blank.ts";
import { windowStore, type Files } from "../packages/editor/src/client/windowStore.ts";

function memory() {
  const disk = new Map<string, string>();
  const io: Files = {
    list: async () => [...disk.keys()].filter((k) => k.endsWith(".json")).sort(),
    read: async (n) => disk.get(n) ?? null,
    write: async (n, t) => void disk.set(n, t),
    pick: async () => null,
    deliver: async (n) => n,
  };
  return { disk, store: windowStore(io, generate as never) };
}

test("a project name is trimmed, one line and capped; its file name is safe", () => {
  assert.equal(cleanTitle("  My \n  shop  "), "My shop");
  assert.equal(cleanTitle("x".repeat(200)).length, TITLE_MAX);
  assert.equal(fileStem("My shop!"), "my-shop");
  assert.equal(fileStem("../../etc/passwd"), "etc-passwd");
  assert.equal(fileStem("   "), "untitled");
});

test("renaming sets the title and never leaves it empty", () => {
  assert.equal(setTitle(blankDesign("A"), " B ").title, "B");
  assert.equal(setTitle(blankDesign("A"), "  ").title, "Untitled");
});

test("a new project is a file named after it, with that title, and a taken name gets a number", async () => {
  const { disk, store } = memory();
  const a = await store.designs!.create("My shop");
  assert.equal(a.file, "my-shop.json");
  assert.equal(a.design?.title, "My shop");
  assert.equal(disk.get(".last"), "my-shop.json");
  const b = await store.designs!.create("My shop");
  assert.equal(b.file, "my-shop-2.json");
  assert.equal(b.design?.title, "My shop");
  assert.equal((await store.designs!.create()).design?.title, "Untitled");
});
