import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { parseArgs, UsageError } from "../packages/screen2app/bin/flags.ts";
import { nativeExtra } from "../packages/screen2app/bin/nativeflags.ts";
import { generate } from "../packages/screen2app/src/index.ts";
import { root } from "./helpers/cli-io.ts";

const design = JSON.parse(readFileSync(join(root, "examples/pantry/design.json"), "utf8"));
const f = (...x: string[]) => parseArgs(["d.json", "--out", "o", "--target", "one", ...x]);
const fails = (a: string[], re: RegExp, d: unknown = design) => assert.throws(() => nativeExtra(f(...a), d), (e: Error) => e instanceof UsageError && re.test(e.message), a.join(" "));
const withUrl = (dataUrl: unknown) => ({ ...design, native: { dataUrl } });

test("parseArgs accepts the four native flags", () => {
  const a = f("--native", "android", "--app-name", "Pantry Pro", "--android-id", "a.b", "--data-url", "https://h");
  assert.deepEqual([a.val.native, a.val["app-name"], a.val["android-id"], a.val["data-url"]], ["android", "Pantry Pro", "a.b", "https://h"]);
});

test("--native must be android", () => fails(["--native", "ios"], /android/));

test("the other three flags need --native", () => {
  for (const a of [["--android-id", "x.y"], ["--app-name", "X"], ["--data-url", "https://h"]]) fails(a, /--native android/);
});

test("a bad id or app name is a usage error with the validator message", () => {
  fails(["--native", "android", "--android-id", "pantry"], /two segments/);
  fails(["--native", "android", "--app-name", "A&B"], /app name/);
  assert.deepEqual(nativeExtra(f("--native", "android"), design), { native: { platform: "android" } });
});

test("--data-url is checked and normalised", () => {
  for (const u of ["ftp://h", "https://u:p@h", "https://h/?q=1", "https://h/#x", "nonsense"]) fails(["--native", "android", "--data-url", u], /data URL/);
  assert.equal(nativeExtra(f("--native", "android", "--data-url", "https://h:8080/v1/"), design).native?.dataUrl, "https://h:8080/v1");
});

test("--help lists --native", () => {
  const r = spawnSync("bun", [join(root, "packages/screen2app/bin/screen2app.ts"), "--help"], { encoding: "utf8" });
  assert.match(r.stdout, /--native android/);
});

test("design native.dataUrl is used, the flag wins, a bad value gets the flag's message", () => {
  const on = ["--native", "android"];
  assert.equal(nativeExtra(f(...on), withUrl("http://127.0.0.1:4173/")).native?.dataUrl, "http://127.0.0.1:4173");
  assert.equal(nativeExtra(f(...on, "--data-url", "https://flag"), withUrl("https://design")).native?.dataUrl, "https://flag");
  const msg = (a: string[], d: unknown) => { try { nativeExtra(f(...a), d); } catch (e) { return (e as Error).message; } };
  assert.equal(msg(on, withUrl("ftp://h")), msg([...on, "--data-url", "ftp://h"], design));
  assert.match(msg(on, withUrl(5)) ?? "", /data URL/);
});

test("without --native the design field changes nothing", () => {
  const files = (d: unknown) => [...generate(d, { target: "one", pageSize: 2, extra: { ...nativeExtra(f(), d) } }).files];
  assert.deepEqual(nativeExtra(f(), withUrl("https://h")), {});
  assert.deepEqual(files(withUrl("https://h")), files(design));
});

test("a rejected data URL never echoes the password, token or fragment", () => {
  const secrets = ["hunter2", "tok123", "frag99"];
  const bad = ["https://svc:hunter2@h.example/v1", "https://h.example/v1?token=tok123", "https://h.example/v1#frag99", "https://h.example/v1/?a=tok123#frag99"];
  const seen = (fn: () => unknown) => { try { fn(); } catch (e) { return (e as Error).message; } throw new Error("no throw"); };
  for (const u of bad) {
    for (const m of [seen(() => nativeExtra(f("--native", "android", "--data-url", u), design)),
      seen(() => nativeExtra(f("--native", "android"), withUrl(u)))]) {
      assert.match(m, /data URL/);
      for (const s of secrets) assert.ok(!m.includes(s), `${u}: ${m}`);
    }
  }
  assert.match(seen(() => nativeExtra(f("--native", "android", "--data-url", "ftp://h.example/p"), design)), /must use http or https/);
});
