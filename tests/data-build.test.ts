// Building a design with tables: One writes, applies and checks the migrations, and stops before a change that loses data.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pendingOf } from "../packages/screen2app/bin/datastage.ts";
import { runMerge } from "../packages/screen2app/bin/merge-cmd.ts";
import { columnsOf, dataWarnings, lostBetween } from "../packages/screen2app/src/targets/one/dbloss.ts";
import { generate } from "../packages/screen2app/src/index.ts";
import { parseArgs } from "../packages/screen2app/bin/flags.ts";
import { runGenerate } from "../packages/screen2app/bin/run.ts";
import type { Runner } from "../packages/screen2app/src/net/index.ts";
import { fakeIo, tmp } from "./helpers/cli-io.ts";
import { pantry, withData } from "./helpers/data.ts";

test("pendingOf reads One's status lines", () => {
  assert.deepEqual(pendingOf("applied 2027_init\npending 2027_add_note\npending 2028_x\n"), ["2027_add_note", "2028_x"]);
  assert.deepEqual(pendingOf("applied 2027_init\n"), []);
});

const run = async (extra: string[], runner: Runner, design: unknown = withData()) => {
  const out = tmp(), file = join(dirname(dirname(out)), "d.json");
  writeFileSync(file, JSON.stringify(design));
  const t = fakeIo({ runner, env: { S2A_TEST_PACKAGE_JSON: "1" } });
  const code = await runGenerate(parseArgs([file, "--out", out, "--target", "one", "--page-size", "2", "--json", ...extra]), t.io);
  return { code, ev: t.out().trim().split("\n").map((l) => JSON.parse(l)), err: t.err(), out };
};
const calls: string[][] = [];
const one = (status: string): Runner => async (cmd) => { calls.push(cmd); return { code: 0, stderr: "", stdout: cmd[2] === "status" ? status : "" }; };
const failed = (r: { ev: { phase: string; kind: string; cause: string }[] }) => r.ev.find((e) => e.phase === "build" && e.kind === "failed")?.cause ?? "";

test("--verify writes, applies and checks the migrations before the build", async () => {
  calls.length = 0;
  const r = await run(["--verify"], one("applied 2027_init\n"));
  assert.equal(r.code, 0, r.err);
  assert.deepEqual(calls.filter((c) => c[0] === "one").map((c) => c.slice(1, 3).join(" ").trim()), ["data generate", "data migrate", "data status", "verify"]);
});

test("a migration still pending after migrate fails the run and names it, and the build does not start", async () => {
  calls.length = 0;
  const r = await run(["--verify"], one("applied 2027_init\npending 2027_bad\n"));
  assert.notEqual(r.code, 0);
  assert.match(failed(r), /still pending after migrate: 2027_bad/);
  assert.ok(!calls.some((c) => c[0] === "one" && c[1] === "verify"), "no build after a failed data step");
});

test("nothing runs without --build or --verify, or for a design with no tables", async () => {
  calls.length = 0;
  assert.equal((await run([], one(""))).code, 0);
  assert.equal((await run(["--verify"], one(""), pantry())).code, 0);
  assert.equal(calls.filter((c) => c[0] === "one" && c[1] === "data").length, 0);
});

const files = (d: unknown) => generate(d as never, { target: "one", pageSize: 2 }).files;
const cols = (...cs: unknown[]) => ({ name: "item", columns: cs });
const [name, storage, place, qty] = [{ name: "name", type: "text" }, { name: "storage", type: "text" }, { name: "place", type: "text" }, { name: "qty", type: "whole" }];
const schemaOf = (...tables: unknown[]) => files(withData(tables)).get("db/schema.ts")!;

test("the tables and columns are read back from a generated schema", () => {
  const s = schemaOf(cols(name, storage), { name: "shop_list", columns: [qty] });
  assert.deepEqual([...columnsOf(s)].map(([t, c]) => [t, [...c]]), [["item", ["id", "name", "storage"]], ["shop_list", ["id", "qty"]]]);
});

test("a removed or renamed column, or a removed table, is what would be lost; an added one is not", () => {
  const was = schemaOf(cols(name, storage), { name: "list", columns: [qty] });
  assert.deepEqual(lostBetween(was, schemaOf(cols(name, place), { name: "list", columns: [qty] })), ["item.storage"]);
  assert.deepEqual(lostBetween(was, schemaOf(cols(name, storage, qty))), ["list"]);
  assert.deepEqual(lostBetween(was, schemaOf(cols(name, storage, qty), { name: "list", columns: [qty, name] })), []);
  assert.deepEqual(dataWarnings(new Map(), new Map([["db/schema.ts", was]])), [], "a first schema loses nothing");
});

const tree = (dir: string, f: Map<string, string>) => { for (const [p, t] of f) { mkdirSync(dirname(join(dir, p)), { recursive: true }); writeFileSync(join(dir, p), t); } return dir; };

test("merge warns about a rename, still merges cleanly, and leaves the migrations and the database alone", () => {
  const root = dirname(dirname(tmp())), [b, o, t, out] = ["base", "ours", "theirs", "merged"].map((n) => join(root, n));
  const was = files(withData([cols(name, storage)]));
  tree(b, was); tree(o, was); tree(t, files(withData([cols(name, place)])));
  writeFileSync(join(o, "db/migrations-keep.txt"), "x");
  const err: string[] = [];
  const code = runMerge([b, o, t, "-o", out], { stdout: { write: () => true }, stderr: { write: (s: string) => (err.push(s), true) } } as never);
  assert.equal(code, 0, err.join(""));
  assert.match(err.join(""), /warning: db\/schema\.ts no longer has item\.storage: applying that migration loses the data in them/);
  assert.match(readFileSync(join(out, "db/schema.ts"), "utf8"), /place: string\(\)/);
  assert.equal(readFileSync(join(out, "db/migrations-keep.txt"), "utf8"), "x", "files only in ours stay");
});

test("merge says nothing when the design only adds columns", () => {
  const root = dirname(dirname(tmp())), [b, o, t, out] = ["base2", "ours2", "theirs2", "merged2"].map((n) => join(root, n));
  tree(b, files(withData([cols(name)]))); tree(o, files(withData([cols(name)]))); tree(t, files(withData([cols(name, qty)])));
  const err: string[] = [];
  assert.equal(runMerge([b, o, t, "-o", out], { stdout: { write: () => true }, stderr: { write: (s: string) => (err.push(s), true) } } as never), 0);
  assert.ok(!/warning/.test(err.join("")));
});
