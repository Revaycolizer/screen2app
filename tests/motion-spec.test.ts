// packages/motion, imported from outside its folder: spec data, spring sampling, generated CSS.
import { test } from "node:test";
import assert from "node:assert/strict";
import { KINDS, SLIDE_SPEC, SPRING, motionCss, springEasing } from "../packages/motion/index.ts";

test("spring easing starts at 0, ends at 1, settles within 350-700 ms, is deterministic", () => {
  const a = springEasing(SPRING.stiffness, SPRING.damping, SPRING.mass);
  const pts = a.css.match(/^linear\((.*)\)$/)![1].split(", ").map(Number);
  assert.equal(pts[0], 0);
  assert.equal(pts[pts.length - 1], 1);
  assert.ok(Math.max(...pts) > 1, "an underdamped spring overshoots a little");
  assert.ok(a.ms >= 350 && a.ms <= 700, `settle ${a.ms} ms`);
  assert.deepEqual(springEasing(360, 26, 1), a);
  assert.ok(springEasing(360, 60, 1).ms < 700, "a heavily damped spring still settles");
});

test("slide table matches the Canvas numbers", () => {
  assert.deepEqual(SLIDE_SPEC.slide, { axis: "x", enter: 1, exit: -0.3 });
  assert.deepEqual(SLIDE_SPEC.slideLeft, { axis: "x", enter: -1, exit: 0.3 });
  assert.deepEqual(SLIDE_SPEC.slideUp, { axis: "y", enter: 1, exit: -0.3 });
  assert.deepEqual(SLIDE_SPEC.slideDown, { axis: "y", enter: -1, exit: 0.3 });
  assert.deepEqual([...KINDS], ["slide", "slideLeft", "slideUp", "slideDown", "fade", "expand", "none"]);
});

test("motionCss is deterministic and covers every kind and back", () => {
  const css = motionCss({ motion: "standard" });
  assert.equal(motionCss({ motion: "standard" }), css);
  for (const k of KINDS.filter((x) => x !== "none")) assert.match(css, new RegExp(`active-view-transition-type\\([^)]*\\b${k}\\b`), k);
  assert.match(css, /active-view-transition-type\(back\)/);
  assert.doesNotMatch(css, /active-view-transition-type\([^)]*\bnone\b/, "none never opens a view transition");
  assert.match(css, /cubic-bezier\(0\.2, 0, 0, 1\)/);
});

test("every --md-motion token used is defined", () => {
  for (const motion of ["standard", "expressive"] as const) {
    const css = motionCss({ motion });
    const used = new Set([...css.matchAll(/var\((--md-motion-[\w-]+)/g)].map((m) => m[1]));
    const defined = new Set([...css.matchAll(/(--md-motion-[\w-]+)\s*:/g)].map((m) => m[1]));
    for (const u of used) assert.ok(defined.has(u), `${motion}: ${u} undefined`);
    assert.ok(used.size > 8);
  }
});

test("expressive swaps the moving curve for the spring, standard keeps the cubic-bezier", () => {
  assert.match(motionCss({ motion: "expressive" }), /--md-motion-move-ease: var\(--md-motion-spring\)/);
  assert.match(motionCss({ motion: "standard" }), /--md-motion-move-ease: var\(--md-motion-ease\)/);
});

test("reduced motion zeroes every duration; name and selector are options with neutral defaults", () => {
  const css = motionCss({ motion: "standard" });
  const block = css.slice(css.indexOf("prefers-reduced-motion"));
  for (const t of ["slide", "fade", "expand"]) assert.match(block, new RegExp(`--md-motion-${t}-ms: 0ms`));
  assert.match(css, /main \{\s*view-transition-name: motion-screen/);
  assert.match(motionCss({ motion: "standard", name: "x-screen", selector: "main[data-a]" }), /main\[data-a\] \{\s*view-transition-name: x-screen/);
});
