// install-one.sh runs the One installer only when its sha256 equals the committed pin.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { mkTmp } from "./helpers/tmp.ts";

const root = resolve(import.meta.dirname, "..");
const body = "#!/bin/sh\necho stub-installer-ran\n";
const sha = (s: string) => createHash("sha256").update(s).digest("hex");

/** a throwaway root whose curl is a stub that writes `served` to the -o file */
function setup(served: string, pinned: string) {
  const d = mkTmp(join(tmpdir(), "inst-"));
  mkdirSync(join(d, "scripts"));
  copyFileSync(join(root, "scripts/install-one.sh"), join(d, "scripts/install-one.sh"));
  copyFileSync(join(root, ".one-version"), join(d, ".one-version"));
  writeFileSync(join(d, ".one-installer.sha256"), `${sha(pinned)}  one-install.sh\n`);
  const bin = join(d, "bin");
  mkdirSync(bin);
  writeFileSync(join(d, "served.sh"), served);
  writeFileSync(join(bin, "curl"), `#!/bin/sh\necho "$@" > "${d}/curl.args"\nwhile [ $# -gt 1 ]; do [ "$1" = "-o" ] && out="$2"; shift; done\ncp "${d}/served.sh" "$out"\n`);
  chmodSync(join(bin, "curl"), 0o755);
  const r = spawnSync("bash", ["scripts/install-one.sh"], { cwd: d, encoding: "utf8", env: { ...process.env, PATH: `${bin}:${process.env.PATH}` } });
  return { d, r };
}

test("a matching installer runs, and curl is bounded and https only", () => {
  const { d, r } = setup(body, body);
  assert.match(r.stdout, /stub-installer-ran/);
  const args = readFileSync(join(d, "curl.args"), "utf8");
  for (const f of ["--proto =https", "--tlsv1.2", "--connect-timeout 15", "--max-time 300"]) assert.ok(args.includes(f), f);
});

test("a changed installer aborts, is never run and says how to re-pin", () => {
  const { d, r } = setup(body + "echo tampered\n", body);
  assert.equal(r.status, 1);
  assert.doesNotMatch(r.stdout, /stub-installer-ran/);
  assert.match(r.stderr, /sha256 mismatch/);
  assert.match(r.stderr, /re-pin/);
  assert.equal(existsSync(join(d, ".cache/one-install.sh")), false);
  assert.equal(existsSync(join(d, ".cache/one-install.sh.part")), false);
});

test("the committed pin is one sha256 line", () => {
  assert.match(readFileSync(join(root, ".one-installer.sha256"), "utf8"), /^[0-9a-f]{64}  one-install\.sh\n$/);
});
