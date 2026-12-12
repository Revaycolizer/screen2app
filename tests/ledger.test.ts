// Third design "Ledger": requirement rows hold, Canvas kinds only, links resolve, all 7 transitions,
// generated with the generator as it is (deterministic, no file but ui/Unsupported.tsx uses <Unsupported, files <= 100 lines).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { generate } from "../packages/screen2app/src/index.ts";
import { validateDesign } from "../packages/screen2app/src/core/validate.ts";
import { KINDS } from "../packages/screen2app/src/core/kinds.ts";

const root = new URL("..", import.meta.url).pathname;
const doc = JSON.parse(readFileSync(root + "examples/ledger/design.json", "utf8"));
const ids = new Set<string>(doc.frames.map((f: { id: string }) => f.id));
const at = (i: number) => doc.frames[i];
const kindsOn = (id: string) => {
  const f = doc.frames.find((x: { id: string }) => x.id === id);
  const out: string[] = [];
  for (const g of doc.groups) if (g.x >= f.x && g.x < f.x + 412) for (const i of g.items) out.push(i.kind);
  return out;
};
const count = (id: string, kind: string) => kindsOn(id).filter((k) => k === kind).length;
const items = () => doc.groups.flatMap((g: { items: any[] }) => g.items);
const links = () => items().flatMap((i: any) => [i.action, ...Object.values(i.actions ?? {})]).filter(Boolean) as { to: string; transition: string }[];

test("ledger: 11 screens, custom seed, both modes, validateDesign ok", () => {
  assert.ok(doc.frames.length >= 8);
  assert.equal(doc.frames.length, 11);
  assert.equal(doc.paletteKey, "custom");
  assert.equal(doc.customPalette.seed, "#B3541E");
  assert.equal(doc.theme.bothModes, true);
  assert.equal(validateDesign(doc).ok, true);
  assert.equal(at(0).id, "home");
});

test("ledger: every requirement row holds by kinds per screen", () => {
  assert.ok(count("home", "tabs") === 1 && count("home", "bottomNav") === 1 && count("home", "listItem") >= 6 && count("home", "extendedFab") === 1);
  assert.ok(count("categories", "listItem") >= 6 && count("categories", "divider") === 1, "nested lists");
  assert.ok(count("search-empty", "searchBar") === 1 && count("search-empty", "chip") === 2 && count("search-empty", "button") === 1);
  assert.ok(count("search-loading", "linearProgress") === 1 && count("search-loading", "loadingIndicator") === 1 && count("search-loading", "circularProgress") === 1);
  assert.ok(count("search-error", "snackbar") === 1 && count("search-error", "button") === 1);
  assert.ok(count("add-amount", "textField") === 1 && count("add-amount", "select") === 1 && count("add-amount", "chip") === 4);
  assert.ok(count("add-details", "textField") === 2 && count("add-details", "radio") === 2 && count("add-details", "button") === 2);
  assert.ok(count("add-invalid", "snackbar") === 1 && count("add-invalid", "textField") === 3);
  assert.ok(count("add-review", "card") === 1 && count("add-review", "checkbox") === 1 && count("add-review", "slider") === 1 && count("add-review", "toolbar") === 1);
  assert.ok(count("settings", "dialog") === 1 && count("settings", "select") === 1 && count("settings", "slider") === 1 && count("settings", "bottomNav") === 1);
  assert.ok(count("settings-sheet", "box") === 1 && count("settings-sheet", "button") === 1);
  assert.ok(items().some((i: any) => i.id === "add-invalid" || i.supporting === "Enter an amount above 0"));
});

test("ledger: links resolve and carry all 7 transitions (Clear = none)", () => {
  for (const l of links()) assert.ok(l.to === "back" || ids.has(l.to), l.to);
  const seen = new Set(links().map((l) => l.transition));
  for (const t of ["slide", "slideLeft", "slideUp", "slideDown", "fade", "expand", "none"]) assert.ok(seen.has(t), t);
  const clear = items().find((i: any) => i.id === "empty-clear");
  assert.deepEqual(clear.action, { to: "home", transition: "none" });
  assert.ok(links().some((l) => l.transition === "slideLeft" && l.to !== "back"), "slideLeft forward");
  assert.ok(links().some((l) => l.transition === "slideDown" && l.to !== "back"), "slideDown forward");
});

test("ledger: generate twice is byte-identical, no file but ui/Unsupported.tsx uses <Unsupported, files <= 100 lines", () => {
  const a = generate(doc, { target: "one", pageSize: 2 }).files;
  const b = generate(doc, { target: "one", pageSize: 2 }).files;
  assert.equal(a.size, b.size);
  for (const [path, text] of a) {
    assert.equal(text, b.get(path), path);
    if (path !== "ui/Unsupported.tsx") assert.ok(!text.includes("<Unsupported"), path);
    assert.ok(text.split("\n").length <= 101, `${path} lines`);
  }
});
