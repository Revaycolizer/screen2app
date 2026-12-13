// README and docs: required content, every CLI flag documented, example READMEs match their designs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { KINDS } from "../packages/screen2app/src/core/kinds.ts";
import { oneSupportedKinds } from "../packages/screen2app/src/targets/one/index.ts";

const root = new URL("..", import.meta.url).pathname;
const read = (p: string) => readFileSync(join(root, p), "utf8");
const lines = (p: string) => read(p).split("\n").length - 1;

const flagSource = read("packages/screen2app/bin/flags.ts");
const list = (name: string) => [...flagSource.match(new RegExp(`const ${name} = \\[([^\\]]*)\\]`))![1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
const flags = [...list("BOOL"), ...list("VALUE")];

test("flags.ts still lists the flags this test reads", () => {
  assert.ok(flags.length >= 20, `found ${flags.length}`);
});

test("README.md is under 100 lines and covers the required topics", () => {
  const md = read("README.md");
  assert.ok(lines("README.md") <= 99, `${lines("README.md")} lines`);
  for (const re of [/Canvas design/, /One/, /bun install/, /bun run install:one/, /bun run example pantry/, /npm install/, /npm run install:one/,
    /npm run example -- pantry/, /scripts\/one\.sh build/,
    /CLI flags/, /builtin/, /Zod/, /Valibot/, /ArkType/, /Merge on regenerate/, /no automated test runs the app on Android/, /part types roughly checked/, /no asset fetching/,
    /`\.ts` file and Node refuses `\.ts` under `node_modules`/, /engines/, /\.one-version/]) assert.match(md, re, String(re));
});

test("the quickstart is one command, with the step list kept below", () => {
  const md = read("README.md");
  assert.ok(md.includes("npm install && npm run quickstart"));
  assert.ok(md.includes("bun install && bun run quickstart"));
  assert.ok(md.indexOf("bun install && bun run quickstart") < md.indexOf("bun run install:one"));
  assert.match(md, /one\.sh dev/);
});

test("docs/cli.md says which one --build and --verify use, and what --verify runs", () => {
  const md = read("docs/cli.md");
  for (const re of [/from your `PATH`/, /\.cache\/one\/bin/, /own tests and audits/]) assert.match(md, re, String(re));
});

test("docs/validation.md says the generator is the authority and lists the gaps", () => {
  const md = read("docs/validation.md");
  for (const w of ["generator stays the authority", "frame: \"blank\"", "duplicate", "`axis`", "`badge`"]) assert.ok(md.includes(w), w);
});

test("every flag of the CLI source is in README.md and docs/cli.md", () => {
  for (const f of flags) for (const doc of ["README.md", "docs/cli.md"]) assert.ok(read(doc).includes(`--${f}`), `--${f} missing in ${doc}`);
});

test("docs/cli.md lists every exit code and the progress modes", () => {
  const md = read("docs/cli.md");
  for (const code of ["0", "1", "3", "4", "5", "130"]) assert.match(md, new RegExp(`\\| ${code} \\|`), `exit ${code}`);
  for (const w of ["--plain", "--json", "--quiet", "NO_COLOR", ".screen2app", "--offline"]) assert.ok(md.includes(w), w);
});

test("docs/merge.md and docs/architecture.md carry their key facts", () => {
  assert.match(read("docs/merge.md"), /screen2app\.ts merge .*-o/);
  for (const w of ["<<<<<<< ours", "Exit codes"]) assert.ok(read("docs/merge.md").includes(w), w);
  for (const w of ["registerTarget", "validate", "parse", "writer"]) assert.ok(read("docs/architecture.md").includes(w), w);
});

test("docs/limits.md names exactly the kinds the One target cannot draw", () => {
  const md = read("docs/limits.md");
  const missing = KINDS.filter((k) => !oneSupportedKinds().includes(k));
  assert.ok(missing.length > 0);
  for (const k of missing) assert.ok(md.includes(`\`${k}\``), k);
  const bullet = md.match(/kinds have no component[\s\S]*?\n- /)![0];
  for (const k of oneSupportedKinds()) assert.ok(!bullet.includes(`\`${k}\``), `${k} is drawn`);
  assert.match(md, new RegExp(`The other ${oneSupportedKinds().length} kinds`));
});

test("every README and doc is under 100 lines", () => {
  const docs = readdirSync(join(root, "docs")).map((n) => `docs/${n}`);
  const pk = readdirSync(join(root, "packages")).map((n) => `packages/${n}/README.md`);
  const ex = readdirSync(join(root, "examples")).map((n) => `examples/${n}/README.md`);
  for (const p of [...docs, ...pk, ...ex]) assert.ok(lines(p) <= (p.startsWith("examples") ? 40 : 99), `${p}: ${lines(p)}`);
});

test("each example README gives its screen count, name and command", () => {
  for (const name of readdirSync(join(root, "examples"))) {
    const d = JSON.parse(read(`examples/${name}/design.json`));
    const md = read(`examples/${name}/README.md`);
    assert.ok(md.includes(`${d.frames.length} screens`), `${name}: ${d.frames.length} screens`);
    assert.ok(md.includes(`bun run example ${name}`), name);
    assert.ok(md.includes(`npm run example -- ${name}`), name);
    for (const f of d.frames as { name: string }[]) assert.ok(md.includes(f.name), `${name}: screen ${f.name}`);
  }
});
