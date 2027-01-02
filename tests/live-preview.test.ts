import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseDesign } from "../packages/screen2app/src/core/parse.ts";
import { emitPart } from "../packages/screen2app/src/targets/one/parts.ts";
import labels from "../packages/screen2app/labels/en.json" with { type: "json" };
import { move, parseHandler, resolve, showing, start } from "../packages/editor/src/client/live.ts";
import { cssVars, plan } from "../packages/editor/src/client/liveMotion.ts";

const design = JSON.parse(readFileSync(new URL("../examples/pantry/design.json", import.meta.url), "utf8"));
const model = parseDesign(design);

test("handlers are read from the code the generator writes", () => {
  assert.deepEqual(parseHandler('() => go("/detail", "slide")'), { kind: "go", to: "/detail", transition: "slide" });
  assert.deepEqual(parseHandler('() => go("back", "none")'), { kind: "go", to: "back", transition: "none" });
  assert.deepEqual(parseHandler('() => go("open:low-dialog")'), { kind: "open", part: "low-dialog" });
  assert.deepEqual(parseHandler('tabs({"1":["/map","fade"]})'), { kind: "tabs", map: { 1: ["/map", "fade"] } });
  assert.equal(parseHandler("() => alert(1)"), null);
  assert.equal(parseHandler("() => go(not json)"), null);
});

test("every handler the generator writes for the example designs is understood", () => {
  let seen = 0;
  for (const n of ["pantry", "trailhead", "ledger"]) {
    const m = parseDesign(JSON.parse(readFileSync(new URL(`../examples/${n}/design.json`, import.meta.url), "utf8")));
    for (const s of m.screens) for (const node of s.nodes) for (const p of node.type === "list" ? node.list.rows : node.parts) {
      const e = emitPart({ ...p, validate: undefined }, { frameW: s.w, screenId: s.id, pos: "single", submitId: null, labels });
      for (const [k, v] of e.props) {
        if (typeof v !== "object" || v === null || !("code" in v)) continue;
        seen++;
        assert.ok(parseHandler((v as { code: string }).code), `${n}/${s.id}/${p.id}.${k}: ${(v as { code: string }).code}`);
      }
    }
  }
  assert.ok(seen > 5, "the examples have links");
});

test("resolve calls the action the code names, and ignores code it cannot read", () => {
  const log: string[] = [];
  const a = { go: (to: string, t?: string) => log.push(`go ${to} ${t}`), open: (p: string) => log.push(`open ${p}`) };
  resolve('() => go("/x", "fade")', a)();
  resolve('() => go("open:d")', a)();
  resolve('tabs({"2":["/y"],"0":["/z","slide"]})', a)(2);
  resolve('tabs({"2":["/y"]})', a)(5);
  resolve("nonsense", a)();
  assert.deepEqual(log, ["go /x fade", "open d", "go /y fade", ]);
});

test("a trail opens screens by route, goes back through them, and remembers each transition", () => {
  const [a, b] = model.screens;
  let tr = start(a.id);
  assert.equal(move(model, tr, "back"), null, "nothing to go back to");
  assert.equal(move(model, tr, a.route), null, "already showing");
  assert.equal(move(model, tr, "/nowhere"), null);
  const m = move(model, tr, b.route, "slideUp")!;
  assert.deepEqual([showing(m.trail), m.t, m.dir, m.from], [b.id, "slideUp", "forward", a.id]);
  const back = move(model, m.trail, "back")!;
  assert.deepEqual([showing(back.trail), back.t, back.dir, back.from], [a.id, "slideUp", "back", b.id]);
  assert.equal(move(model, tr, b.route)!.t, "slide", "a link with no transition slides");
});

test("motion: slide puts the new screen over the old one, and back reverses it", () => {
  const f = plan("slide", "forward")!;
  assert.equal(f.ms, 420);
  assert.deepEqual([f.enter.from.x, f.enter.to.x, f.enter.front], [1, 0, true]);
  assert.deepEqual([f.exit.to.x, f.exit.to.o, f.exit.front], [-0.3, 0.6, false]);
  const b = plan("slide", "back")!;
  assert.deepEqual([b.exit.to.x, b.exit.front], [1, true], "the screen being left slides out to the right, on top");
  assert.deepEqual([b.enter.from.x, b.enter.from.o, b.enter.front], [-0.3, 0.6, false]);
});

test("motion: fade keeps the old screen opaque; expand scales; none and unknown kinds do not animate", () => {
  const f = plan("fade", "forward")!;
  assert.deepEqual([f.enter.from.o, f.exit.to.o], [0, 1]);
  const e = plan("expand", "forward")!;
  assert.deepEqual([e.enter.from.s, e.exit.to.s], [0.92, 1.06]);
  assert.equal(plan("none", "forward"), null);
  assert.equal(plan("spin", "forward"), null);
  const v = cssVars(f.enter, f);
  assert.deepEqual([v["--fx"], v["--ms"], v.zIndex], ["0%", "300ms", 2]);
});
