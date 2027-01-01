// The native flag only adds files and replaces three; every other byte of the web tree stays.
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { ROLES } from "../packages/screen2app/src/theme/scheme.ts";
import { copyNative, copyNativeForms } from "../packages/screen2app/src/targets/one/runtime.ts";
import { generate } from "../packages/screen2app/src/index.ts";
import { example, NATIVE, withNative } from "./helpers/native.ts";
import { mkTmp } from "./helpers/tmp.ts";

const NAMES = ["pantry", "trailhead", "ledger"];
const REPLACED = new Set(["one.config.ts", "net.ts", "ui/Icon.tsx"]);
const replaceSources = () => [...copyNative().keys(), ...copyNativeForms().keys()];
const ADDED = /^(native\/.+|routes\/_layout\.native\.tsx|routes\/_desktop\.ts|routes\/_commands\.ts|ui\/IconWeb\.tsx|ui\/IconAndroid\.tsx|theme\/icon-font\.css|ui\/[A-Za-z0-9]+\.tsx?)$/;

test("flag on: every flag-off file is kept byte for byte except the replaced ones", () => {
  const replaced = new Set([...REPLACED, ...replaceSources()]);
  for (const name of NAMES) {
    const off = withNative(example(name), null), on = withNative(example(name));
    for (const [path, text] of off) {
      assert.ok(on.has(path), `${name}: ${path} missing`);
      if (!replaced.has(path)) assert.equal(on.get(path), text, `${name}: ${path} changed`);
    }
    for (const p of REPLACED) assert.notEqual(on.get(p), off.get(p), `${name}: ${p} should differ`);
  }
});

test("flag on: the only new paths are native files", () => {
  for (const name of NAMES) {
    const off = withNative(example(name), null), on = withNative(example(name));
    for (const p of on.keys()) if (!off.has(p)) assert.match(p, ADDED, `${name}: unexpected ${p}`);
    assert.ok(on.has("ui/IconWeb.tsx"));
  }
});

test("ui/IconWeb.tsx is the old Icon and ui/Icon.tsx switches on ONE_PLATFORM", () => {
  const off = withNative(example("pantry"), null), on = withNative(example("pantry"));
  assert.equal(on.get("ui/IconWeb.tsx"), off.get("ui/Icon.tsx"));
  const sw = on.get("ui/Icon.tsx")!;
  assert.match(sw, /import \{ Icon as IconWeb \} from "\.\/IconWeb\.tsx";/);
  assert.match(sw, /import \{ Icon as IconAndroid \} from "\.\/IconAndroid\.tsx";/);
  assert.match(sw, /export type \{ IconProps \} from "\.\/IconWeb\.tsx";/);
  assert.match(sw, /export const Icon = process\.env\.ONE_PLATFORM === "android" \? IconAndroid : IconWeb;/);
});

test("copyNative maps folders, replace sources and a missing folder", () => {
  const d = mkTmp(join(process.env.TMPDIR ?? "/tmp", "nat-"));
  mkdirSync(join(d, "lib/deep"), { recursive: true });
  writeFileSync(join(d, "lib/a.ts"), "A");
  writeFileSync(join(d, "lib/deep/b.tsx"), "B");
  writeFileSync(join(d, "lib/skip.md"), "no");
  assert.deepEqual([...copyNative({ ui: join(d, "none"), lib: join(d, "lib") })], [["native/a.ts", "A"], ["native/deep/b.tsx", "B"]]);
  mkdirSync(join(d, "ui"));
  writeFileSync(join(d, "ui/Chip.replace.tsx"), "R");
  writeFileSync(join(d, "ui/New.tsx"), "N");
  assert.deepEqual([...copyNative({ ui: join(d, "ui"), lib: join(d, "none") })].sort(), [["ui/Chip.tsx", "R"], ["ui/New.tsx", "N"]]);
});

test("native/palette.ts has every role in both modes, equal to theme.css", async () => {
  const on = withNative(example("pantry")), css = on.get("theme/theme.css")!;
  const d = mkTmp(join(process.env.TMPDIR ?? "/tmp", "pal-"));
  writeFileSync(join(d, "palette.ts"), on.get("native/palette.ts")!);
  const { palette, scheme } = (await import(join(d, "palette.ts"))) as { palette: Record<"light" | "dark", Record<string, string>>; scheme: string };
  assert.equal(scheme, "both");
  for (const r of ROLES) {
    const m = css.match(new RegExp(`--md-${r}: light-dark\\((#[0-9a-fA-F]{6}), (#[0-9a-fA-F]{6})\\);`));
    assert.ok(m, r);
    assert.deepEqual([palette.light[r], palette.dark[r]], [m![1].toLowerCase(), m![2].toLowerCase()], r);
    for (const c of [palette.light[r], palette.dark[r]]) assert.match(c, /^#[0-9a-f]{6}$/, r);
  }
  assert.equal(Object.keys(palette.light).length, ROLES.length);
  assert.equal(Object.keys(palette.dark).length, ROLES.length);
});

test("routes/_layout.native.tsx loads the theme", () => {
  const layout = withNative(example("pantry")).get("routes/_layout.native.tsx")!;
  assert.match(layout, /import "\.\.\/theme\/theme\.css";/);
  assert.match(layout, /import \{ Slot \} from "one";/);
  assert.match(layout, /return <Slot \/>;/);
});

test("an icon name that cannot be a Material Symbols name is returned as a warning, not written, and the run continues", () => {
  const bad = JSON.parse(JSON.stringify(example("pantry")).replace('"shopping_cart"', '"Shopping Cart"'));
  const real = process.stderr.write.bind(process.stderr), seen: string[] = [];
  process.stderr.write = ((c: string) => { seen.push(String(c)); return true; }) as typeof process.stderr.write;
  let r: ReturnType<typeof generate>;
  try { r = generate(bad, { target: "one", pageSize: 2, extra: { native: NATIVE } }); } finally { process.stderr.write = real; }
  assert.ok(r.files.has("native/palette.ts"));
  assert.match(r.warnings.join("\n"), /icon "Shopping Cart"/);
  assert.ok(!seen.some((s) => s.includes("icon")), seen.join(""));
});
