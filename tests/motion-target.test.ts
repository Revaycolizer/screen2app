// The One target wires packages/motion: tokens file, navigator in nav.ts, transitions in every link path.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generate } from "../packages/screen2app/src/index.ts";

const gen = (name: string) => generate(JSON.parse(readFileSync(new URL(`../examples/${name}/design.json`, import.meta.url), "utf8")), { target: "one", pageSize: 2 }).files;
const pantry = gen("pantry");
const all = [...pantry.entries()];

test("motion stylesheet is generated, web-only, tokenized, and byte-identical on a second run", () => {
  const css = pantry.get("theme/motion.web.css")!;
  assert.match(css, /main\[data-screen\] \{ view-transition-name: s2a-screen; \}/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.equal(gen("pantry").get("theme/motion.web.css"), css);
  assert.match(pantry.get("routes/_layout.web.tsx")!, /import "\.\.\/theme\/motion\.web\.css";[\s\S]*<TransitionMark \/>/);
});

test("expressive designs get the spring token, the packages ship into the app", () => {
  assert.match(pantry.get("theme/motion.web.css")!, /--md-motion-move-ease: var\(--md-motion-spring\)/);
  for (const f of ["motion/run.ts", "motion/spec.ts", "motion/spring.ts", "ui/TransitionMark.tsx"]) assert.ok(pantry.has(f), f);
  assert.ok(!all.some(([k]) => k.startsWith("motion/") && /README|package\.json|test/.test(k)));
});

test("every link path carries its transition: parts, tabs and list rows", () => {
  const screens = all.filter(([k]) => k.startsWith("screens/")).map(([, v]) => v).join("\n");
  assert.match(screens, /go\("\/add", "slideUp"\)/);
  assert.match(screens, /tabs\(\{"2":\["\/settings","fade"\]\}\)/);
  assert.match(pantry.get("lists/GHomeList.tsx")!, /go\(r\.to as string, r\.t \?\? undefined\)/);
  assert.match(pantry.get("data/g-home-list.ts")!, /"t":"slide"/);
  assert.match(pantry.get("nav.ts")!, /createNavigator[\s\S]*useTabs[\s\S]*e\[1\] \?\? "fade"/);
});

test("the generated transition test names the mark and every kind that has a carrier", () => {
  const t = pantry.get("tests/motion.one.test.ts")!;
  for (const k of ["slide forward", "slideUp forward", "fade forward", "slide back"]) assert.ok(t.includes(`"${k}"`), k);
  assert.match(gen("trailhead").get("tests/motion.one.test.ts")!, /"expand forward"[\s\S]*"expand back"/);
});
