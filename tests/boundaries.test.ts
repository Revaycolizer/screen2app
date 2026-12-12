// Boundaries and reuse: the core knows no target, a new target plugs in without core edits,
// reusable folders import nothing outside themselves, the kit has no colors/URLs/copy, READMEs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
import { generate, registerTarget } from "../packages/screen2app/src/index.ts";

const root = new URL("..", import.meta.url).pathname;
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? files(join(dir, n)) : [join(dir, n)]));
const imports = (f: string) => [...readFileSync(f, "utf8").matchAll(/from "([^"]+)"/g)].map((m) => m[1]);
const pkg = (p: string) => join(root, "packages", p);

test("a new target registers and generates with zero core edits", () => {
  registerTarget({ name: "json", description: "model dump", emit: (m) => new Map([["model.json", JSON.stringify(m.screens.map((s) => s.id))]]) });
  const doc = JSON.parse(readFileSync(join(root, "examples/pantry/design.json"), "utf8"));
  const out = generate(doc, { target: "json" }).files;
  assert.deepEqual(JSON.parse(out.get("model.json")!), ["home", "detail", "add", "settings"]);
});

test("core and theme import nothing from targets, One, React or runtime folders", () => {
  for (const dir of ["screen2app/src/core", "screen2app/src/theme"]) {
    for (const f of files(pkg(dir)).filter((x) => x.endsWith(".ts"))) {
      for (const i of imports(f)) assert.ok(!/targets|^one|^react|runtime|resilience|pagination/.test(i), `${f} imports ${i}`);
    }
  }
});

test("resilience and pagination import only their own folder (React only in usePaged.ts)", () => {
  for (const p of ["resilience", "pagination"]) {
    for (const f of files(pkg(p)).filter((x) => x.endsWith(".ts"))) {
      for (const i of imports(f)) {
        const ok = i.startsWith("./") || (i === "react" && f.endsWith("usePaged.ts"));
        assert.ok(ok, `${f} imports ${i}`);
      }
    }
  }
});

test("motion imports only its own folder and names no design, color or URL", () => {
  const designs = ["pantry", "trailhead", "ledger"].flatMap((n) => (existsSync(join(root, "examples", n, "design.json")) ? [JSON.parse(readFileSync(join(root, "examples", n, "design.json"), "utf8")).title] : []));
  for (const f of files(pkg("motion")).filter((x) => x.endsWith(".ts"))) {
    for (const i of imports(f)) assert.ok(i.startsWith("./"), `${f} imports ${i}`);
    const src = readFileSync(f, "utf8");
    assert.doesNotMatch(src.replaceAll("@screen2app/motion", ""), /#[0-9a-fA-F]{3,8}\b|https?:\/\/|screen2app|s2a-|one\b.*router/, `${f}: generator-specific text`);
    for (const name of designs) assert.ok(!src.includes(name), `${f}: design name ${name}`);
  }
});

test("UI kit: one component per drawn kind, themed only by tokens, no URLs or UI copy", () => {
  const ui = pkg("screen2app/src/targets/one/runtime/ui");
  const kit = files(ui);
  const parts = readFileSync(pkg("screen2app/src/targets/one/parts.ts"), "utf8");
  for (const [, file] of parts.matchAll(/file: "(\w+)"/g)) assert.ok(existsSync(join(ui, file + ".tsx")), file);
  const designs = ["pantry", "trailhead"].flatMap((n) => {
    const d = JSON.parse(readFileSync(join(root, "examples", n, "design.json"), "utf8"));
    return [d.title, ...d.frames.map((f: { name: string }) => f.name)];
  });
  for (const f of [...kit, ...files(pkg("resilience")), ...files(pkg("pagination"))].filter((x) => /\.tsx?$/.test(x))) {
    const src = readFileSync(f, "utf8");
    if (f.includes("/ui/")) assert.doesNotMatch(src, /#[0-9a-fA-F]{3,8}\b|rgba?\(/, `${f}: hard-coded color`);
    assert.doesNotMatch(src.replace(/^\s*(\/\/|\*|\/\*).*$/gm, ""), /https?:\/\//, `${f}: URL`);
    for (const name of designs) assert.ok(!src.includes(`"${name}"`), `${f}: design name ${name}`);
    if (f.endsWith(".tsx")) assert.doesNotMatch(src, />\s*[A-Z][a-z]+( [a-z]+)*\s*<\//, `${f}: literal UI copy`);
  }
});

test("each reusable unit has a README under 100 lines with Usage and an example", () => {
  for (const p of ["resilience", "pagination", "motion", "screen2app", "screen2app/src/targets/one/runtime/ui"]) {
    const md = readFileSync(join(pkg(p), "README.md"), "utf8");
    assert.ok(md.split("\n").length <= 100, p);
    assert.match(md, /^## Usage/m, p);
    assert.match(md, /```/, p);
  }
});
