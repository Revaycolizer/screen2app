// Links, imports and commands in the docs resolve; no stale names, paths or credit words.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const docs = [
  "README.md",
  ...readdirSync(join(root, "docs")).map((n) => `docs/${n}`),
  ...readdirSync(join(root, "examples")).map((n) => `examples/${n}/README.md`),
  ...readdirSync(join(root, "packages")).map((n) => `packages/${n}/README.md`),
];
const text = (p: string) => readFileSync(join(root, p), "utf8");
const blocks = (md: string) => [...md.matchAll(/```(\w*)\n([\s\S]*?)```/g)].map((m) => ({ lang: m[1], body: m[2] }));

test("relative markdown links resolve to files", () => {
  for (const p of docs) {
    for (const m of text(p).replace(/```[\s\S]*?```/g, "").matchAll(/\]\(([^)\s]+)\)/g)) {
      const href = m[1].split("#")[0];
      if (!href || /^(https?:|mailto:)/.test(href)) continue;
      assert.ok(existsSync(resolve(root, dirname(p), href)), `${p}: ${href}`);
    }
  }
});

test("relative imports in code blocks resolve from the repository root", () => {
  let n = 0;
  for (const p of docs) for (const b of blocks(text(p))) for (const m of b.body.matchAll(/from "(\.[^"]+)"/g)) {
    n++;
    assert.ok(existsSync(join(root, m[1])), `${p}: ${m[1]}`);
  }
  assert.ok(n >= 10, `only ${n} imports checked`);
});

test("bare @screen2app imports resolve to a package export", () => {
  let n = 0;
  for (const p of docs) for (const m of text(p).matchAll(/from "@screen2app\/([\w-]+)(\/[^"]*)?"/g)) {
    n++;
    const pkg = JSON.parse(readFileSync(join(root, "packages", m[1], "package.json"), "utf8"));
    assert.ok(pkg.exports?.[`.${m[2] ?? ""}`], `${p}: @screen2app/${m[1]}${m[2] ?? ""}`);
  }
  assert.ok(n >= 3, `only ${n} imports checked`);
});

test("paths in shell blocks exist", () => {
  for (const p of docs) for (const b of blocks(text(p)).filter((x) => x.lang === "sh")) {
    for (const m of b.body.matchAll(/(?:^|\s)((?:packages|scripts|examples)\/[\w./-]+)/g)) assert.ok(existsSync(join(root, m[1])), `${p}: ${m[1]}`);
  }
});

test("package scripts named in the README exist", () => {
  const scripts = JSON.parse(text("package.json")).scripts;
  for (const m of text("README.md").matchAll(/(?:bun|npm) run ([\w:-]+)/g)) assert.ok(scripts[m[1]], m[1]);
});

const credit = ["thanks", "inspired " + "by", "powered " + "by", "built " + "with", "credits"];
const procWords = new RegExp(["spi" + "ke", "rou" + "nd \\d", "ga" + "te", "pipe" + "line"].map((w) => (/^\w+$/.test(w) ? `\\b${w}\\b` : w)).join("|"), "i");
const banned: [string, RegExp][] = [
  ["tools dir", /\btools\//], ["home path", /\/home\//], ["old name", new RegExp(["design" + "2app", "\\bd" + "2a\\b", "@d" + "2a", "D" + "2A_"].join("|"), "i")],
  ["work-process wording", procWords], ["credit", new RegExp(`\\b(${credit.join("|")})\\b`, "i")],
];

test("no stale names, local paths, process wording or credit words in the docs", () => {
  for (const p of docs) for (const [what, re] of banned) assert.doesNotMatch(text(p), re, `${p}: ${what}`);
});

test("docs do not print the One version number", () => {
  const v = text(".one-version").trim();
  for (const p of docs) assert.ok(!text(p).includes(v), `${p} has ${v}`);
});
