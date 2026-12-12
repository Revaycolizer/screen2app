import { test } from "node:test";
import assert from "node:assert/strict";
import { attach, createProgress } from "../packages/progress/index.ts";

const feed = (opts: { quiet?: boolean; fail?: boolean }) => {
  let t = 0;
  const p = createProgress({ clock: { now: () => (t += 7) } });
  const text: string[] = [], out: string[] = [];
  attach(p, { write: (s: string) => text.push(s) }, { mode: "plain", quiet: opts.quiet, out: { write: (s: string) => out.push(s) } });
  p.start("generate", "generating");
  p.success("generate");
  p.start("install", "installing");
  p.retry("install", { attempt: 2, of: 5, delayMs: 3200, cause: "ECONNRESET \x1b[31mred\x1b[0m" });
  if (opts.fail) p.failed("install", { cause: "gave up\nafter 5", hint: "re-run" });
  else { p.success("install"); p.done({ files: 2, lines: 9, ms: 90, next: ["cd x", "one dev"] }, "screen2app: done"); }
  return { text: text.join(""), out: out.join("") };
};

test("plain: one timestamped line per event and zero bytes of ESC", () => {
  const { text, out } = feed({});
  const lines = text.trimEnd().split("\n");
  assert.equal(lines.length, 6);
  assert.ok(lines.every((l) => /^\d\d:\d\d:\d\d\.\d{3} \w+ \w+/.test(l)), text);
  assert.ok(!text.includes("\x1b"));
  assert.match(text, /install retry retrying in 4s \(attempt 2 of 5\): ECONNRESET/);
  assert.match(text, /done success 2 files, 9 lines, 90 ms; next: cd x && one dev/);
  assert.equal(out, "screen2app: done\n");
});

test("plain: failure line carries cause and hint", () => {
  assert.match(feed({ fail: true }).text, /install failed gave up after 5 \(\d+ ms\) \| what to do: re-run\n$/);
});

test("quiet: only failures and the summary line", () => {
  const ok = feed({ quiet: true });
  assert.equal(ok.text, "");
  assert.equal(ok.out, "screen2app: done\n");
  const bad = feed({ quiet: true, fail: true });
  assert.equal(bad.text.trimEnd().split("\n").length, 1);
  assert.match(bad.text, /install failed/);
});
