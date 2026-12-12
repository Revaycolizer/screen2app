// Faithful toolbar + loadingIndicator, the model fields they read, and untagged-link defaults.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { generate } from "../packages/screen2app/src/index.ts";
import { defaultSize } from "../packages/screen2app/src/core/kinds.ts";
import { linkOf, partOf } from "../packages/screen2app/src/core/parts.ts";

const root = new URL("..", import.meta.url).pathname;
const trailhead = JSON.parse(readFileSync(join(root, "examples/trailhead/design.json"), "utf8"));
const routes = new Map([["next", { route: "/next" }]]);
const part = (it: object) => partOf({ id: "p", ...it }, routes);

test("trailhead record screen draws toolbar and loadingIndicator, no Unsupported box", () => {
  const { files } = generate(trailhead, { target: "one", pageSize: 2 });
  const src = files.get("screens/RecordScreen.tsx")!;
  assert.doesNotMatch(src, /Unsupported/);
  assert.match(src, /import \{ Toolbar \} from "\.\.\/ui\/Toolbar\.tsx"/);
  assert.match(src, /import \{ LoadingIndicator \} from "\.\.\/ui\/LoadingIndicator\.tsx"/);
  assert.match(src, /<Toolbar part="r-tools"[^>]*variant="tonal"/);
  assert.match(src, /<LoadingIndicator part="r-load"/);
  assert.ok(files.has("ui/Toolbar.tsx") && files.has("ui/loadingShape.ts") && files.has("ui/loadingAnim.ts"));
});

test("a toolbar hugs its icons: 16 + n*48 + (n-1)*4 dp, whatever size the design says", () => {
  for (const n of [2, 3, 4, 6]) {
    const tabs = Array.from({ length: n }, () => ({ label: "", icon: "flag" }));
    const want = 16 + n * 48 + (n - 1) * 4;
    assert.equal(defaultSize({ kind: "toolbar", label: "", icon: null, tabs }).w, want);
    assert.equal(defaultSize({ kind: "toolbar", label: "", icon: null, tabs, size: 999 }).w, want);
  }
  const { files } = generate(trailhead, { target: "one", pageSize: 2 });
  assert.match(files.get("screens/RecordScreen.tsx")!, /<Place id="rg-tools"[^>]* w=\{220\}/);
});

test("the model reads contained, wavy and trackThickness", () => {
  const p = part({ kind: "loadingIndicator", contained: true, wavy: true, trackThickness: 8 });
  assert.deepEqual([p.contained, p.wavy, p.trackThickness], [true, true, 8]);
  const q = part({ kind: "loadingIndicator" });
  assert.deepEqual([q.contained, q.wavy, q.trackThickness], [false, false, null]);
});

test("contained and wavy reach the emitted component props", () => {
  const doc = JSON.parse(JSON.stringify(trailhead));
  const items = doc.groups.flatMap((g: { items: Record<string, unknown>[] }) => g.items);
  Object.assign(items.find((i: { id: string }) => i.id === "r-load"), { contained: true });
  Object.assign(items.find((i: { id: string }) => i.id === "d-prog"), { wavy: true, trackThickness: 8 });
  const { files } = generate(doc, { target: "one", pageSize: 2 });
  assert.match(files.get("screens/RecordScreen.tsx")!, /<LoadingIndicator part="r-load"[^>]* contained/);
  assert.match(files.get("screens/TrailDetailScreen.tsx")!, /<LinearProgress part="d-prog"[^>]* wavy[^>]* thickness=\{8\}/);
});

test("an untagged link slides, an untagged tab link fades, an explicit none stays none", () => {
  assert.equal(linkOf({ to: "next" }, routes)!.transition, "slide");
  assert.equal(linkOf({ to: "back" }, routes)!.transition, "slide");
  assert.equal(linkOf({ to: "next", transition: "none" }, routes)!.transition, "none");
  assert.equal(linkOf({ to: "next", transition: "fade" }, routes)!.transition, "fade");
  const p = part({ kind: "bottomNav", actions: { "tab:0": { to: "next" }, "tab:1": { to: "next", transition: "none" }, icon: { to: "next" } } });
  assert.equal(p.actions["tab:0"].transition, "fade");
  assert.equal(p.actions["tab:1"].transition, "none");
  assert.equal(p.actions.icon.transition, "slide");
  assert.equal(part({ kind: "button", action: { to: "next" } }).action!.transition, "slide");
});

test("generated code for untagged links never passes none", () => {
  const doc = JSON.parse(JSON.stringify(trailhead));
  const strip = (l: { transition?: string }) => void delete l.transition;
  for (const it of doc.groups.flatMap((g: { items: Record<string, unknown>[] }) => g.items)) {
    if (it.action) strip(it.action);
    Object.values(it.actions ?? {}).forEach((l) => strip(l as { transition?: string }));
  }
  const all = [...generate(doc, { target: "one", pageSize: 2 }).files.values()].join("\n");
  assert.match(all, /go\("[^"]*", "slide"\)/);
  assert.doesNotMatch(all, /go\("[^"]*", "none"\)|\["[^"]*","none"\]/);
});
