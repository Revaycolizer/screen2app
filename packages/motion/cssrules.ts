// Per-kind rules: which custom properties each transition type sets (forward and back).
// nt/ns/no = the new screen's start translate/scale/opacity; ot/os/oo = the old screen's end;
// zn/zo = stacking (forward: new on top; back: the old, popped screen on top).
import { SLIDE_SPEC } from "./spec.ts";

const P = "--md-motion-";
const pct = (v: number) => `${Math.round(v * 1000) / 10}%`;
const block = (sel: string, props: [string, string | number][]) => `${sel} { ${props.map(([k, v]) => `${P}${k}: ${v};`).join(" ")} }`;
const v = (name: string) => `var(${P}${name})`;
const ZERO = "0% 0%";

type Shape = { kinds: string[]; fwd: [string, string | number][]; back: [string, string | number][] };

const SHAPES: Shape[] = [
  { kinds: Object.keys(SLIDE_SPEC),
    fwd: [["ms", v("slide-ms")], ["curve", v("move-ease")], ["nt", v("enter")], ["ns", 1], ["no", 1], ["ot", v("exit")], ["os", 1], ["oo", v("parked")], ["zn", 2], ["zo", 1]],
    back: [["nt", v("exit")], ["no", v("parked")], ["ot", v("enter")], ["oo", 1], ["zn", 1], ["zo", 2]] },
  { kinds: ["fade"],
    fwd: [["ms", v("fade-ms")], ["curve", v("ease")], ["nt", ZERO], ["ns", 1], ["no", 0], ["ot", ZERO], ["os", 1], ["oo", 1], ["zn", 2], ["zo", 1]],
    back: [["no", 1], ["oo", 0], ["zn", 1], ["zo", 2]] },
  { kinds: ["expand"],
    fwd: [["ms", v("expand-ms")], ["curve", v("move-ease")], ["nt", ZERO], ["ns", v("scale-in")], ["no", 0], ["ot", ZERO], ["os", v("scale-out")], ["oo", 0], ["zn", 2], ["zo", 1]],
    back: [["ns", v("scale-out")], ["os", v("scale-in")], ["zn", 1], ["zo", 2]] },
];

const type = (kinds: string[]) => `:root:active-view-transition-type(${kinds.join(", ")})`;

export function kindRules(): string[] {
  const out: string[] = [];
  for (const [k, s] of Object.entries(SLIDE_SPEC)) out.push(block(type([k]), [["enter", `${s!.axis === "x" ? pct(s!.enter) + " 0%" : "0% " + pct(s!.enter)}`], ["exit", s!.axis === "x" ? pct(s!.exit) + " 0%" : "0% " + pct(s!.exit)]]));
  for (const s of SHAPES) out.push(block(type(s.kinds), s.fwd));
  for (const s of SHAPES) out.push(block(`:root:active-view-transition-type(back)${type(s.kinds).slice(5)}`, s.back));
  return out;
}
