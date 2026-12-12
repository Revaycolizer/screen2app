import { test } from "node:test";
import assert from "node:assert/strict";
import { attach, createProgress } from "../packages/progress/index.ts";

test("json: every line parses and matches the schema; the last is done with the summary", () => {
  const lines: string[] = [];
  const p = createProgress();
  attach(p, { write: (s: string) => lines.push(s) }, { mode: "json", quiet: true });
  p.start("copy", "copying");
  p.progress("copy", { count: 10, total: 20 });
  p.success("copy");
  p.skipped("install", "offline");
  p.done({ files: 20, lines: 99, ms: 5, next: ["one dev"] }, "headline");
  const all = lines.join("").trimEnd().split("\n").map((l) => JSON.parse(l));
  assert.equal(all.length, 5);   // quiet is ignored in json mode
  for (const e of all) {
    assert.equal(e.v, 1);
    assert.equal(typeof e.t, "number");
    assert.match(e.kind, /^(start|progress|success|failed|skipped|retry)$/);
    assert.equal(typeof e.phase, "string");
  }
  const last = all.at(-1);
  assert.equal(last.phase, "done");
  assert.deepEqual(Object.keys(last.summary).sort(), ["files", "lines", "ms", "next"]);
});
