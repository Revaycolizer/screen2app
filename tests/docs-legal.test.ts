// Licences: MIT for this repository, the Canvas notice and NOTICE verbatim, Apache text in parts, no credit elsewhere.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const read = (p: string) => readFileSync(join(root, p), "utf8");
const APACHE_SHA256 = "cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30";   // LICENSE-2.0.txt from apache.org

const SKIP = new Set(["node_modules", ".cache", ".git", "out", "scratch", "dist", ".next", ".one", ".screen2app"]);
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    if (SKIP.has(n)) return [];
    const f = join(dir, n);
    return statSync(f).isDirectory() ? walk(f) : [f];
  });
const all = walk(root).filter((f) => !/\.(png|jpg|gif|webp)$/.test(f) && !/(^|\/)(package-lock\.json|bun\.lock)$/.test(f) && !/\.generated\.ts$/.test(f));

test("LICENSE is MIT with the repository holder", () => {
  const l = read("LICENSE").split("\n");
  assert.equal(l[0], "MIT License");
  assert.equal(l[2], "Copyright (c) 2026 Revaycolizer");
  assert.match(read("LICENSE"), /Permission is hereby granted, free of charge/);
});

test("every package.json says MIT and Revaycolizer", () => {
  const pk = [join(root, "package.json"), ...readdirSync(join(root, "packages")).map((n) => join(root, "packages", n, "package.json"))];
  assert.equal(pk.length, 8);
  for (const f of pk) {
    const j = JSON.parse(readFileSync(f, "utf8"));
    assert.equal(j.license, "MIT", f);
    assert.equal(j.author, "Revaycolizer", f);
  }
});

test("THIRD_PARTY_LICENSES holds the Canvas licence", () => {
  const t = read("THIRD_PARTY_LICENSES");
  assert.match(t, /Copyright \(c\) 2026 lnkiai/);
  assert.ok(t.split("\n").length <= 100);
});

test("THIRD_PARTY_LICENSES lists every ported file", () => {
  const t = read("THIRD_PARTY_LICENSES");
  const ported = all.filter((f) => /\.(ts|tsx)$/.test(f) && /\bported from\b/i.test(readFileSync(f, "utf8").split("\n").slice(0, 5).join("\n"))).map((f) => relative(root, f));
  ported.push("packages/screen2app/src/theme/presets.json");
  assert.ok(ported.length >= 6, ported.join(","));
  for (const f of ported) assert.ok(t.includes(f), `${f} not listed`);
});

test("the NOTICE entries are carried verbatim and the Apache text is in parts", () => {
  const t = read("THIRD_PARTY_LICENSES");
  for (const w of ["material-components-android", "Aler1x/m3-loading-indicator", "Google LLC"]) assert.ok(t.includes(w), w);
  const parts = [1, 2, 3].map((i) => read(`licenses/Apache-2.0.${i}.txt`));
  for (const [i, p] of parts.entries()) assert.ok(p.split("\n").length <= 100, `part ${i + 1}`);
  assert.equal(createHash("sha256").update(parts.join("")).digest("hex"), APACHE_SHA256);
  assert.match(parts[0], /Apache License\s+Version 2\.0, January 2004/);
  assert.ok(t.includes(APACHE_SHA256) && t.includes("licenses/Apache-2.0.1.txt"));
});

test("credit words appear only in THIRD_PARTY_LICENSES and licenses/", () => {
  const re = new RegExp(`\\b(thanks|${"inspired " + "by"}|${"powered " + "by"}|${"built " + "with"}|credits)\\b`, "i");
  const hits = all.filter((f) => !statSync(f).isDirectory() && re.test(readFileSync(f, "utf8")) && !/^(THIRD_PARTY_LICENSES|licenses\/)/.test(relative(root, f)) && !f.endsWith("docs-links.test.ts") && !f.endsWith("docs-legal.test.ts"));
  assert.deepEqual(hits.map((f) => relative(root, f)), []);
});
