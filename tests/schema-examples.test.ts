import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { generate } from "../packages/screen2app/src/index.ts";
import { compileDesign, readJson, root } from "./fixtures/schema/ajv.ts";
import { mkTmp } from "./helpers/tmp.ts";

const validate = compileDesign();
const dir = (n: string) => `schemas/examples/${n}`;
const tmp = () => mkTmp(join(process.env.TMPDIR ?? "/tmp", "schema-ex-"));
const bin = join(root, "packages/screen2app/bin/screen2app.ts");
const zodPin = readJson("package.json").devDependencies.zod;

test("builtin example validates and generates validation/config.ts with every keyword", () => {
  const doc = readJson(dir("builtin"), "design.json");
  assert.equal(validate(doc), true, JSON.stringify(validate.errors));
  const { files } = generate(doc, { target: "one" });
  const cfg = files.get("validation/config.ts")!;
  assert.match(cfg, /export const kind = "builtin"/);
  for (const k of ["required", "minLength", "maxLength", "pattern", "messages", "type", "minimum", "maximum", "server"]) assert.ok(cfg.includes(`"${k}"`), k);
});

test("standard-schema example validates and the CLI generates it offline", () => {
  const d = dir("standard-schema");
  assert.equal(validate(readJson(d, "design.json")), true, JSON.stringify(validate.errors));
  const out = join(tmp(), "app");
  const r = spawnSync(process.execPath, [bin, join(root, d, "design.json"), "--out", out, "--target", "one", "--validator", "standard-schema",
    "--schemas", join(root, d, "schemas.ts"), "--deps", `zod@${zodPin}`, "--offline", "--plain"], { encoding: "utf8", cwd: root });
  assert.equal(r.status, 0, r.stderr);
  assert.ok(existsSync(join(out, "validation/config.ts")));
  assert.equal(readFileSync(join(out, "validation/schemas.ts"), "utf8"), readFileSync(join(root, d, "schemas.ts"), "utf8"));
  assert.match(readFileSync(join(out, "validation/config.ts"), "utf8"), /user\.name\.server/);
});
