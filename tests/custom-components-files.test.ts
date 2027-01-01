// Reading `components/` beside the design, and the command line carrying it into the app.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { readComponentFiles } from "../packages/screen2app/src/index.ts";
import { runGenerate } from "../packages/screen2app/bin/run.ts";
import { parseArgs } from "../packages/screen2app/bin/flags.ts";
import { fakeIo, tmp } from "./helpers/cli-io.ts";
import { design, SRC } from "./helpers/custom.ts";
import { mkTmp } from "./helpers/tmp.ts";

test("reading the folder: text files only, no links, no dot files, and it is bounded", () => {
  const dir = mkTmp(join(process.env.TMPDIR ?? "/tmp", "cmp-"));
  const put = (p: string, s: string) => { mkdirSync(dirname(join(dir, p)), { recursive: true }); writeFileSync(join(dir, p), s); };
  put("components/A.tsx", "a"); put("components/sub/b.css", "b"); put("components/pic.png", "x"); put("components/.hidden.ts", "h"); put("secret.txt", "s");
  symlinkSync(join(dir, "secret.txt"), join(dir, "components/link.tsx"));
  assert.deepEqual(Object.keys(readComponentFiles(join(dir, "design.json"))), ["components/A.tsx", "components/sub/b.css"]);
  assert.deepEqual(readComponentFiles(join(tmp(), "design.json")), {});
  put("components/Big.ts", "x".repeat(2_100_000));
  assert.throws(() => readComponentFiles(join(dir, "design.json")), /too large/);
});

test("the command line copies the folder beside the design into the app", async () => {
  const dir = mkTmp(join(process.env.TMPDIR ?? "/tmp", "cmp-"));
  mkdirSync(join(dir, "components"));
  for (const [k, v] of Object.entries(SRC)) writeFileSync(join(dir, k), v);
  writeFileSync(join(dir, "design.json"), JSON.stringify(design()));
  const out = tmp(), t = fakeIo();
  assert.equal(await runGenerate(parseArgs([join(dir, "design.json"), "--out", out, "--target", "one"]), t.io), 0, t.err());
  assert.ok(existsSync(join(out, "components/Rating.tsx")) && existsSync(join(out, "components/Stars.tsx")));
  const screens = readdirSync(join(out, "screens")).map((f) => readFileSync(join(out, "screens", f), "utf8")).join("\n");
  assert.match(screens, /<CustomRating part="r1"/);
});
