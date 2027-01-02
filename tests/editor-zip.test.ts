import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { crc32, zip } from "../packages/editor/src/client/zip.ts";
import { unzip } from "./helpers/unzip.ts";

const files = new Map([["b/two.txt", "second\n"], ["a.txt", "héllo ☃ 𝄞\n"], ["empty.txt", ""]]);

test("crc32 of the standard check string", () => assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926));

test("the same files give the same bytes, in path order", () => {
  assert.deepEqual(zip(files, "app"), zip(new Map([...files].reverse()), "app"));
});

test("the archive reads back: names, contents and checksums", () => {
  assert.deepEqual([...unzip(zip(files, "app"))], [["app/a.txt", "héllo ☃ 𝄞\n"], ["app/b/two.txt", "second\n"], ["app/empty.txt", ""]]);
});

// and with a real unzip, when the machine has one
test("unzip accepts it", { skip: spawnSync("unzip", ["-v"]).error ? "no unzip here" : false }, () => {
  const d = mkdtempSync(join(tmpdir(), "zip-"));
  try {
    writeFileSync(join(d, "a.zip"), zip(files, "app"));
    const r = spawnSync("unzip", ["-t", join(d, "a.zip")], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /No errors detected/);
  } finally { rmSync(d, { recursive: true, force: true }); }
});
