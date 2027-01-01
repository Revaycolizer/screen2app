// A component of the designer's own: declared in the design, written as components/<Name>.tsx beside it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { validateDesign } from "../packages/screen2app/src/core/validate.ts";
import { design, gen, RATING, SRC, screen } from "./helpers/custom.ts";
import { pantry } from "./helpers/flow.ts";

test("a declared component and a part using it is a valid design", () => {
  assert.ok(validateDesign(design()).ok);
});

test("the checker names what is wrong: an undeclared component, an unknown prop, a wrong type, a bad name, a source", () => {
  const msg = (d: unknown) => { const r = validateDesign(d); return r.ok ? "" : r.problems.join("\n"); };
  const ghost = design(); (ghost.groups.at(-1)!.items[0] as { kind: string }).kind = "custom:Ghost";
  assert.match(msg(ghost), /does not declare \(components\.Ghost\)/);
  assert.match(msg(design({ nope: 1 })), /declares no prop "nope"/);
  assert.match(msg(design({ stars: "five" })), /props\.stars must be a number/);
  assert.match(msg(design({ tint: "red" })), /props\.tint must be a colour/);
  assert.match(msg(design({ mode: "moon" })), /must be one of star, heart/);
  assert.match(msg(design({}, { source: "one" })), /no source/);
  const bad = design(); (bad as unknown as { components: Record<string, unknown> }).components = { rating: RATING, Other: { props: { part: { type: "text" }, x: { type: "wat" }, c: { type: "choice" } } } };
  const m = msg(bad);
  assert.ok(/starts with a capital/.test(m) && /not one of part/.test(m) && /type must be one of/.test(m) && /needs a list of options/.test(m), m);
});

test("the part draws as its component, with the values set and the defaults, at the declared size", () => {
  const { files, model } = gen(design({ stars: 4, tint: "#ff0000" }));
  const s = screen(files);
  assert.match(s, /import \{ Rating as CustomRating \} from "\.\.\/components\/Rating\.tsx";/);
  assert.match(s, /<CustomRating part="r1" stars=\{4\} title="Rate it" tint="#ff0000" mode="star" \/>/);
  const p = model.screens.flatMap((x) => x.nodes).flatMap((n) => (n.type === "group" ? n.parts : [])).find((q) => q.id === "r1")!;
  assert.deepEqual([p.size, p.size2], [200, 48]);
});

test("a prop set to false is written out, because the component may default to true", () => {
  const s = screen(gen(design({ readonly: false, stars: 0 })).files);
  assert.match(s, /<CustomRating part="r1" stars=\{0\} title="Rate it" readonly=\{false\} mode="star" \/>/);
  assert.ok(!/readonly/.test(screen(gen(design({})).files)), "not set and no default: left out");
});

test("the whole components folder is copied, so a component can import its helpers", () => {
  const { files } = gen(design());
  assert.equal(files.get("components/Stars.tsx"), SRC["components/Stars.tsx"]);
  assert.equal(files.get("components/Rating.tsx"), SRC["components/Rating.tsx"]);
});

test("a design that uses none copies nothing, even when the folder exists", () => {
  const { files } = gen(pantry());
  assert.ok(![...files.keys()].some((k) => k.startsWith("components/")));
});

test("a missing file, or one that does not export the component, stops with the fix", () => {
  assert.throws(() => gen(design(), {}), /component "Rating": components\/Rating\.tsx was not found beside the design/);
  assert.throws(() => gen(design(), { "components/Rating.tsx": "export default function Rating() { return null; }" }), /must export a component named Rating/);
  assert.doesNotThrow(() => gen(design(), { "components/Rating.tsx": "const Rating = () => null;\nexport { Rating };" }));
});

test("browser-only code in a component is a warning", () => {
  const w = gen(design(), { ...SRC, "components/Rating.tsx": "export function Rating() { return <b>{window.innerWidth}</b>; }" }).warnings;
  assert.match(w.join("\n"), /components\/Rating\.tsx uses window/);
  assert.deepEqual(gen(design()).warnings, []);
});
