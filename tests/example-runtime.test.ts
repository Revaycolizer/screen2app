// scripts/example.sh picks the CLI runtime: S2A_RUNTIME, else bun under `bun run`, else node.
import { test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { delimiter, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { mkTmp } from "./helpers/tmp.ts";

const root = resolve(import.meta.dirname, "..");
// real bun: PATH first (CI uses setup-bun), then ~/.bun/bin/bun; absolute so shims cannot shadow it
const bunCandidates = [
  ...(process.env.PATH ?? "").split(delimiter).filter(Boolean).map((d) => join(d, "bun")),
  join(homedir(), ".bun/bin/bun"),
];
const bunBin = bunCandidates.find((c) => existsSync(c) && spawnSync(c, ["--version"]).status === 0);
const hasBun = bunBin !== undefined;

// fake node/bun that record their own name instead of running the CLI
function shims(): { dir: string; log: string; env: NodeJS.ProcessEnv } {
  const dir = mkTmp(join(tmpdir(), "rt-"));
  const log = join(dir, "log");
  for (const n of ["node", "bun"]) {
    writeFileSync(join(dir, n), `#!/bin/sh\necho ${n} >> "${log}"\n`);
    chmodSync(join(dir, n), 0o755);
  }
  const { S2A_RUNTIME, npm_config_user_agent, ...rest } = process.env;
  void S2A_RUNTIME;
  void npm_config_user_agent;
  const env: NodeJS.ProcessEnv = { ...rest, PATH: `${dir}:${process.env.PATH}` };
  return { dir, log, env };
}
const seen = (log: string) => readFileSync(log, "utf8").trim();
const run = (env: NodeJS.ProcessEnv, out: string) =>
  spawnSync("bash", [join(root, "scripts/example.sh"), "ledger", out], { encoding: "utf8", env });

test("a bad S2A_RUNTIME exits 2 with a message", () => {
  const s = shims();
  const r = run({ ...s.env, S2A_RUNTIME: "deno" }, join(s.dir, "o"));
  assert.equal(r.status, 2);
  assert.match(r.stderr, /S2A_RUNTIME must be node or bun/);
});

test("plain bash with S2A_RUNTIME unset runs node", () => {
  const s = shims();
  assert.equal(run(s.env, join(s.dir, "o")).status, 0);
  assert.equal(seen(s.log), "node");
});

test("S2A_RUNTIME=bun overrides the default", () => {
  const s = shims();
  assert.equal(run({ ...s.env, S2A_RUNTIME: "bun" }, join(s.dir, "o")).status, 0);
  assert.equal(seen(s.log), "bun");
});

test("an npm launch runs node", () => {
  const s = shims();
  const env = { ...s.env, npm_config_user_agent: "npm/10.0.0 node/v22.18.0 linux x64" };
  assert.equal(run(env, join(s.dir, "o")).status, 0);
  assert.equal(seen(s.log), "node");
});

test("`bun run example` with S2A_RUNTIME unset runs bun", { skip: !hasBun }, () => {
  const s = shims();
  const r = spawnSync(bunBin ?? "bun", ["run", "example", "ledger", join(s.dir, "o")], { cwd: root, encoding: "utf8", env: s.env });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(seen(s.log), "bun");
});
