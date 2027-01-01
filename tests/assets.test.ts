import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fromBase64, toBase64 } from "../packages/screen2app/src/assets/base64.ts";
import { buildEmbedded } from "../packages/screen2app/src/assets/embed.ts";
import { useEmbeddedAssets } from "../packages/screen2app/src/assets/source.ts";
import { generate } from "../packages/screen2app/src/generate.ts";

const pantry = JSON.parse(readFileSync(new URL("../examples/pantry/design.json", import.meta.url), "utf8"));

test("base64 without Buffer gives what Buffer gives, for every length", () => {
  for (let n = 0; n < 12; n++) {
    const b = Uint8Array.from({ length: n }, (_, i) => (i * 37 + 11) % 256);
    assert.equal(toBase64(b), Buffer.from(b).toString("base64"));
    assert.deepEqual(fromBase64(toBase64(b)), b);
  }
});

// An app window has no disk: it generates from an embedded copy, and the output must be the same bytes.
test("generating from the embedded copy gives the disk's files, byte for byte", () => {
  const disk = generate(pantry, { target: "one", extra: { native: { platform: "android" } } });
  const { text, binary } = buildEmbedded();
  useEmbeddedAssets(text, binary);
  try {
    const embedded = generate(pantry, { target: "one", extra: { native: { platform: "android" } } });
    assert.deepEqual([...embedded.files], [...disk.files]);
  } finally {
    useEmbeddedAssets(null);
  }
});

// The window build refuses any `node:` import, so the generator's imports must stay free of them (disk access goes through assets).
test("nothing generate.ts imports reaches a node: module", () => {
  const src = resolve(import.meta.dirname, "../packages/screen2app/src");
  const seen = new Set<string>(), bad: string[] = [];
  const visit = (file: string) => {
    if (seen.has(file)) return;
    seen.add(file);
    // real import lines only: a template inside an emitter holds the generated app's own imports
    const text = readFileSync(file, "utf8").replace(/^(?:import|export) type .*$/gm, "");
    for (const m of text.matchAll(/^(?:import|export)\b[^"'\n;]*?(?:from\s*)?["']([^"']+)["']/gm)) {
      if (m[1].startsWith("node:")) bad.push(`${file.slice(src.length + 1)} imports ${m[1]}`);
      else if (m[1].startsWith(".") && m[1].endsWith(".ts")) visit(resolve(dirname(file), m[1]));
    }
  };
  visit(join(src, "generate.ts"));
  assert.deepEqual(bad, []);
  assert.ok(seen.size > 50, `only ${seen.size} files were followed`);
  assert.ok(readdirSync(src).includes("generate.ts"));
});
