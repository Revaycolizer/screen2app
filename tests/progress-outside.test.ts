// The package stands alone: no import of the generator, and it runs from a copy elsewhere.
import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { mkTmp } from "./helpers/tmp.ts";

const dir = new URL("../packages/progress/", import.meta.url).pathname;

test("progress imports nothing outside its own folder (and no node: modules)", () => {
  for (const f of readdirSync(dir).filter((n) => n.endsWith(".ts"))) {
    for (const m of readFileSync(join(dir, f), "utf8").matchAll(/from\s+"([^"]+)"/g)) assert.match(m[1], /^\.\/[\w-]+\.ts$/, `${f} imports ${m[1]}`);
  }
});

test("progress runs from a copy in $TMPDIR", () => {
  const to = mkTmp(join(process.env.TMPDIR ?? "/tmp", "pg-"));
  cpSync(dir, join(to, "progress"), { recursive: true });
  writeFileSync(join(to, "t.ts"), `import { createProgress, attach } from "./progress/index.ts";
const p = createProgress({ phases: ["a"] }); attach(p, process.stdout, { mode: "json" });
p.start("a", "x"); p.success("a"); p.done({ files: 1, lines: 1, ms: 1, next: [] });`);
  const r = spawnSync("node", ["t.ts"], { cwd: to, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim().split("\n").length, 3);
});
