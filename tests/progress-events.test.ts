// @screen2app/progress: event order and content, with a fake clock.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createProgress } from "../packages/progress/index.ts";

const rig = () => {
  const c = { t: 1000, now() { return this.t; } };
  return { c, p: createProgress({ clock: c }) };
};
const sum = { files: 3, lines: 30, ms: 42, next: ["one dev"] };
const run = (p: ReturnType<typeof createProgress>, c: { t: number }, skip: string[] = []) => {
  for (const ph of ["validate", "generate", "init", "copy", "install", "build"]) {
    if (skip.includes(ph)) { p.skipped(ph, "not needed"); continue; }
    p.start(ph, ph + " label");
    c.t += 5;
    p.success(ph);
  }
};

test("normal run event order", () => {
  const { c, p } = rig();
  run(p, c, ["install", "build"]);
  p.done(sum, "headline");
  const e = p.events();
  assert.deepEqual(e.filter((x) => x.kind === "start").map((x) => x.phase), ["validate", "generate", "init", "copy"]);
  assert.deepEqual(e.map((x) => x.phase).filter((v, i, a) => a.indexOf(v) === i), ["validate", "generate", "init", "copy", "install", "build", "done"]);
  assert.equal(e.at(-1)!.phase, "done");
  assert.deepEqual(e.at(-1)!.summary, sum);
  assert.ok(e.every((x) => x.v === 1));
});

test("retried install emits retry events with attempt, of and delay", () => {
  const { c, p } = rig();
  p.start("install", "installing");
  p.retry("install", { attempt: 2, of: 5, delayMs: 3200, cause: "ECONNRESET" });
  c.t += 3200;
  p.success("install");
  const r = p.events().find((x) => x.kind === "retry")!;
  assert.deepEqual([r.attempt, r.of, r.delayMs, r.cause], [2, 5, 3200, "ECONNRESET"]);
});

test("failed install carries cause and hint, and ends the run", () => {
  const { p } = rig();
  p.start("install", "installing");
  p.failed("install", { cause: "E404 zod9", hint: "check the name in --deps" });
  const f = p.events().at(-1)!;
  assert.equal(f.kind, "failed");
  assert.equal(f.cause, "E404 zod9");
  assert.equal(f.hint, "check the name in --deps");
  assert.throws(() => p.start("build", "x"), /failed/);
});

test("skipped phase has a reason", () => {
  const { p } = rig();
  p.skipped("install", "no dependencies");
  assert.equal(p.events()[0].message, "no dependencies");
  assert.equal(p.events()[0].kind, "skipped");
});

test("order is enforced; no event after done; a second failed throws", () => {
  const { c, p } = rig();
  assert.throws(() => p.success("copy"), /not running/);
  p.start("copy", "c");
  assert.throws(() => p.start("install", "i"), /still running/);
  p.success("copy");
  assert.throws(() => p.start("validate", "v"), /out of order/);
  p.done(sum);
  assert.throws(() => p.start("build", "b"), /done/);
  const q = rig().p;
  q.start("copy", "c");
  q.failed("copy", { cause: "x", hint: "y" });
  assert.throws(() => q.failed("copy", { cause: "x", hint: "y" }), /failed/);
  void c;
});

test("events carry elapsed ms from the fake clock", () => {
  const { c, p } = rig();
  c.t += 10;
  p.start("copy", "c");
  c.t += 250;
  p.progress("copy", { count: 10, total: 84 });
  c.t += 40;
  p.success("copy");
  p.done(sum);
  const e = p.events();
  assert.deepEqual(e.map((x) => x.t), [10, 260, 300, 300]);
  assert.equal(e[2].elapsedMs, 290);
  assert.equal(e[3].elapsedMs, 300);
});
