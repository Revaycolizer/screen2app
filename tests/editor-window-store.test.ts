import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generate } from "../packages/screen2app/src/generate.ts";
import { windowStore, type Files } from "../packages/editor/src/client/windowStore.ts";
import { unzip } from "./helpers/unzip.ts";

const pantry = JSON.parse(readFileSync(new URL("../examples/pantry/design.json", import.meta.url), "utf8"));

/** the app's folder in memory, with the platform's three extras recorded */
function memory(picked: { name: string; text: string } | null = null) {
  const disk = new Map<string, string>(), out = { zips: new Map<string, Uint8Array>() };
  const io: Files = {
    list: async () => [...disk.keys()].filter((k) => k.endsWith(".json")).sort(),
    read: async (n) => disk.get(n) ?? null,
    write: async (n, t) => void disk.set(n, t),
    pick: async () => picked,
    deliver: async (n, b) => (out.zips.set(n, b), `Saved ${n}`),
  };
  return { disk, out, store: windowStore(io, generate as never) };
}

test("a new window makes a blank design, and a blank design exports", async () => {
  const { disk, store, out } = memory();
  const l = await store.load();
  assert.equal(l.file, "untitled.json");
  assert.equal(l.design?.frames.length, 1);
  assert.deepEqual([...disk.keys()].sort(), [".last", "untitled.json"]);
  const r = await store.exportProject(l.design!, { name: "blank-app" });
  assert.ok(r.ok, r.text);
  const got = unzip(out.zips.get("blank-app.zip")!);
  assert.ok(got.has("blank-app/one.config.ts") && got.has("blank-app/screens/HomeScreen.tsx"));
});

test("save writes the file, and the next start opens the design that was last open", async () => {
  const a = memory();
  await a.store.load();
  const d = JSON.parse(a.disk.get("untitled.json")!);
  await a.store.save({ ...d, title: "Changed" });
  assert.equal(JSON.parse(a.disk.get("untitled.json")!).title, "Changed");
  assert.ok(a.disk.get("untitled.json")!.endsWith("}\n"));
  await a.store.designs!.create();
  const again = windowStore({ list: async () => [...a.disk.keys()].filter((k) => k.endsWith(".json")).sort(), read: async (n) => a.disk.get(n) ?? null, write: async (n, t) => void a.disk.set(n, t), pick: async () => null, deliver: async () => "" }, generate as never);
  assert.equal((await again.load()).file, "untitled-2.json");
});

test("the zip holds exactly the files the generator makes, under the folder name", async () => {
  const { store, out } = memory();
  const r = await store.exportProject(pantry, { name: "pantry-app" });
  assert.ok(r.ok, r.text);
  assert.match(r.text, /Saved pantry-app\.zip \(85 files\)/);
  const want = generate(pantry, { target: "one" }).files;
  const got = unzip(out.zips.get("pantry-app.zip")!);
  assert.deepEqual([...got], [...want].map(([k, v]) => [`pantry-app/${k}`, v]));
});

test("the Android option gives what the CLI's --native android gives", async () => {
  const { store, out } = memory();
  const r = await store.exportProject(pantry, { name: "p", native: { appName: " Pantry ", androidId: "dev.example.pantry" } });
  assert.ok(r.ok, r.text);
  const want = generate(pantry, { target: "one", extra: { native: { platform: "android", appName: "Pantry", androidId: "dev.example.pantry" } } }).files;
  assert.deepEqual([...unzip(out.zips.get("p.zip")!)], [...want].map(([k, v]) => [`p/${k}`, v]));
});

test("a bad name or a bad design is refused with the reasons, and nothing is handed out", async () => {
  const { store, out } = memory();
  const a = await store.exportProject(pantry, { name: "../x" });
  assert.deepEqual([a.ok, a.text], [false, "the folder name may use letters, digits, dot, dash and underscore"]);
  const b = await store.exportProject({ frames: [], groups: [] }, { name: "x" });
  assert.equal(b.ok, false);
  assert.ok(b.text.length > 0);
  const c = await store.exportProject(pantry, { name: "x", native: { androidId: "Not An Id" } });
  assert.equal(c.ok, false);
  assert.equal(out.zips.size, 0);
});

test("a picked file is kept under a free name; a file that is not a design is reported, not opened", async () => {
  const ok = memory({ name: "My Design.json", text: JSON.stringify(pantry) });
  await ok.store.load();
  const l = await ok.store.designs!.pick!();
  assert.equal(l?.file, "My-Design.json");
  assert.equal(l?.design?.title, "Pantry");
  const bad = memory({ name: "x.json", text: "{\"hello\": 1}" });
  await bad.store.load();
  const r = await bad.store.designs!.pick!();
  assert.match(r?.error ?? "", /not a screen2app design/);
  assert.equal(memory().store.designs!.pick !== undefined, true);
  assert.equal(await memory(null).store.designs!.pick!(), null);
});
