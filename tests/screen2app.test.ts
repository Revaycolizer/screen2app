// screen2app from outside its folder: determinism, part ids, one file per screen, line limit,
// lists through usePaged, a second design with no generator change, the CLI.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { generate, generateToDir } from "../packages/screen2app/src/index.ts";
import { mkTmp } from "./helpers/tmp.ts";

const root = new URL("..", import.meta.url).pathname;
const design = (n: string) => JSON.parse(readFileSync(join(root, "examples", n, "design.json"), "utf8"));
const opts = { target: "one", pageSize: 2 };
const tmp = () => mkTmp(join(process.env.TMPDIR ?? "/tmp", "s2a-"));

for (const name of ["pantry", "trailhead"]) {
  test(`${name}: two runs into two dirs are byte-identical`, () => {
    const a = generateToDir(design(name), join(tmp(), "a"), opts);
    const b = generateToDir(design(name), join(tmp(), "b"), opts);
    assert.equal(a.files, b.files);
    for (const [path] of generate(design(name), opts).files) {
      assert.equal(readFileSync(join(a.out, path), "utf8"), readFileSync(join(b.out, path), "utf8"), path);
      assert.equal(readFileSync(join(a.base, path), "utf8"), readFileSync(join(a.out, path), "utf8"), "base snapshot = output");
    }
  });

  test(`${name}: every part id is kept, one file per screen, every file <= 100 lines`, () => {
    const { model, files } = generate(design(name), opts);
    const all = [...files.values()].join("\n");
    const ids = design(name).groups.flatMap((g: { items: { id: string }[] }) => g.items.map((i) => i.id));
    for (const id of ids) assert.ok(all.includes(`part=${JSON.stringify(id)}`) || all.includes(`"id":${JSON.stringify(id)}`), `part ${id} missing`);
    for (const s of model.screens) assert.ok(files.has(`screens/${s.ident}.tsx`), s.id);
    for (const [p, body] of files) assert.ok(body.split("\n").length - 1 <= 100, p);
    const rowTemplate = [...files].filter(([p]) => p.startsWith("lists/")).map(([, b]) => b);
    for (const b of rowTemplate) assert.match(b, /part=\{r\.id\}/);
  });

  test(`${name}: list screens render through usePaged and call the network only via net.ts`, () => {
    const { model, files } = generate(design(name), opts);
    assert.ok(model.lists.length >= 1);
    for (const [p, body] of files) {
      if (p.startsWith("lists/")) assert.match(body, /usePaged\(/);
      if (/^(screens|lists|ui)\//.test(p)) assert.doesNotMatch(body, /\bfetch\(/, p);
    }
    for (const l of model.lists) assert.ok([...files.values()].some((b) => b.includes(`from "../lists/`) && b.includes(l.id)), l.id);
  });
}

test("the UI kit, resilience and pagination files are identical in both apps", () => {
  const a = generate(design("pantry"), opts).files;
  const b = generate(design("trailhead"), opts).files;
  const shared = [...a.keys()].filter((p) => /^(ui|resilience|pagination)\//.test(p));
  assert.ok(shared.length > 30);
  for (const p of shared) assert.equal(a.get(p), b.get(p), p);
});

test("CLI: --target one exits 0; unknown target and bad design exit non-zero with a message", () => {
  const cli = join(root, "packages/screen2app/bin/screen2app.ts");
  const ok = spawnSync("node", [cli, join(root, "examples/pantry/design.json"), "--out", join(tmp(), "app"), "--target", "one"], { encoding: "utf8" });
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /4 screens/);
  const bad = spawnSync("node", [cli, join(root, "examples/pantry/design.json"), "--out", join(tmp(), "x"), "--target", "flutter"], { encoding: "utf8" });
  assert.notEqual(bad.status, 0);
  assert.match(bad.stderr, /unknown target "flutter"/);
  assert.throws(() => generate({ frames: [{ id: "a", name: "A", x: 0, y: 0 }], groups: [{ id: "g", x: 0, y: 0, axis: "x", items: [{ id: "i", kind: "nope", label: "", icon: null, variant: "filled", action: { to: "zzz" } }] }] }, opts), /unknown kind "nope"[\s\S]*names no screen/);
});
