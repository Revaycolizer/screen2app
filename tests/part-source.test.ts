// A part can choose its implementation: our kit (default) or One's own control, skinned from the theme.
import { test } from "node:test";
import assert from "node:assert/strict";
import { generate } from "../packages/screen2app/src/index.ts";
import { validateDesign as validate } from "../packages/screen2app/src/core/validate.ts";
import { readFileSync } from "node:fs";
import { pantry } from "./helpers/flow.ts";

const withSource = (source?: unknown) => {
  const d = structuredClone(pantry()) as { groups: { items: Record<string, unknown>[] }[] };
  const sw = d.groups.flatMap((g) => g.items).find((i) => i.kind === "switch" || i.kind === "checkbox")!;
  sw.kind = "switch";
  if (source !== undefined) sw.source = source;
  return d;
};
const files = (d: unknown) => generate(d as never, { target: "one", pageSize: 2 }).files;

test("no source, or \"kit\", generates the same files and no One control", () => {
  const a = files(withSource()), b = files(withSource("kit"));
  assert.deepEqual([...a.keys()], [...b.keys()]);
  for (const [k, v] of a) assert.equal(b.get(k), v, k);
  assert.ok(!a.has("ui/OneSwitch.tsx"));
});

test("source \"one\" draws that part with One's Switch and ships the skinned control", () => {
  const f = files(withSource("one"));
  assert.ok(f.has("ui/OneSwitch.tsx"));
  const ui = f.get("ui/OneSwitch.tsx")!;
  assert.match(ui, /UI\.Switch\.Root/);
  assert.match(ui, /c\("primary"\)/, "coloured from the theme");
  assert.ok([...f].some(([k, v]) => k.startsWith("screens/") && /<OneSwitch /.test(v)), "a screen uses it");
});

test("a bad source is a problem, and so is One for a kind it has no control for", () => {
  const bad = validate(withSource("maybe") as never);
  assert.ok(!bad.ok && bad.problems.some((p) => /source must be "kit" or "one"/.test(p)));
  const d = withSource("one") as { groups: { items: Record<string, unknown>[] }[] };
  d.groups[0].items[0].kind = "card"; d.groups[0].items[0].source = "one";
  const r = validate(d as never);
  assert.ok(!r.ok && r.problems.some((p) => /no control for kind "card"/.test(p)));
  assert.ok(validate(withSource("one") as never).ok);
});

test("One's Switch is drawn like the kit's: same track, thumb sizes, positions and check mark", () => {
  const dir = new URL("../packages/screen2app/src/targets/one/runtime/ui/", import.meta.url);
  const kit = readFileSync(new URL("Switch.tsx", dir), "utf8"), one = readFileSync(new URL("OneSwitch.tsx", dir), "utf8");
  const has = (src: string, ...bits: string[]) => bits.forEach((b) => assert.ok(src.includes(b), `${b} missing`));
  const both = ["width: 52", "height: 32", "borderRadius: 16", 'c("primary")', 'c("surfaceContainerHighest")', 'c("outline")', 'c("onPrimary")', "width: on ? 24 : 16", "height: on ? 24 : 16", 'name="check" size={16}'];
  has(kit, ...both); has(one, ...both);
  assert.ok(kit.includes("left: on ? 24 : 6") && one.includes("left: on ? 24 : 6"), "thumb position");
});
