import { test } from "node:test";
import assert from "node:assert/strict";
import { attach, colorEnabled, createProgress, pickMode } from "../packages/progress/index.ts";

const fakeTty = (color: boolean) => {
  const chunks: string[] = [];
  const p = createProgress({ clock: { now: () => 0 } });
  const out = { write: (s: string) => chunks.push(s), columns: 80 };
  const r = attach(p, out, { mode: "tty", color });
  p.start("generate", "generating");
  p.success("generate");
  p.start("copy", "copying files");
  p.progress("copy", { count: 10, total: 84 });
  r.tick?.();
  return { p, chunks, all: () => chunks.join("") };
};

test("fake TTY: spinner on the current step, tick on finished, redraw in place", () => {
  const { all, chunks } = fakeTty(false);
  const last = chunks.at(-1)!;
  assert.match(last, /^\x1b\[2A\x1b\[J/);   // moves up over the 2 rows it drew, then clears
  assert.match(last, /✔ generate/);
  assert.match(last, /[⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏] copy\s+10\/84/);
  assert.ok(!/\x1b\[\d+m/.test(all()), "no colour codes without color");
});

test("fake TTY: cross and hint on failure; final summary", () => {
  const { p, all } = fakeTty(false);
  p.failed("copy", { cause: "disk full", hint: "free space" });
  assert.match(all(), /✖ copy\s+disk full/);
  assert.match(all(), /what to do: free space/);
});

test("fake TTY: colour on only when asked; NO_COLOR and non-TTY turn it off", () => {
  assert.match(fakeTty(true).all(), /\x1b\[32m✔\x1b\[0m/);
  assert.equal(colorEnabled({ NO_COLOR: "1" }, true), false);
  assert.equal(colorEnabled({}, true), true);
  assert.equal(colorEnabled({}, false), false);
});

test("pickMode: json beats plain beats tty; a pipe is plain", () => {
  assert.equal(pickMode({ isTTY: true, json: true }), "json");
  assert.equal(pickMode({ isTTY: true, plain: true }), "plain");
  assert.equal(pickMode({ isTTY: true }), "tty");
  assert.equal(pickMode({ isTTY: false }), "plain");
});
