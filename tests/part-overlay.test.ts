// Menu, popover and sheet: parts that a press opens. Drawn where the design puts them, hidden in the app until a link opens them.
import { test } from "node:test";
import assert from "node:assert/strict";
import { generate } from "../packages/screen2app/src/index.ts";
import { validateDesign } from "../packages/screen2app/src/core/validate.ts";
import { deleteItem } from "../packages/editor/src/ops/edit.ts";
import { insertItem } from "../packages/editor/src/ops/insert.ts";
import { linkAt, openables, setLink, slotsOf } from "../packages/editor/src/ops/links.ts";
import { locate } from "../packages/editor/src/ops/find.ts";
import { INSERTABLE } from "../packages/editor/src/client/kinds.ts";
import type { Design } from "../packages/editor/src/ops/types.ts";
import { pantry } from "./helpers/flow.ts";

const ITEMS = (press: unknown) => [
  { id: "more", kind: "iconButton", label: "More", icon: "more_vert", variant: "standard", ...(press ? { action: press } : {}) },
  { id: "m1", kind: "menu", label: "", icon: null, variant: "filled", tabs: [{ label: "Edit", icon: "edit" }, { label: "Delete", icon: "delete" }], actions: { "tab:0": { to: "settings", transition: "fade" } } },
  { id: "pop", kind: "popover", label: "Tip", supporting: "Long press to reorder.", icon: null, variant: "filled" },
  { id: "sh", kind: "sheet", label: "Share", supporting: "Send this list", icon: null, variant: "filled", tabs: [{ label: "Copy link", icon: "link" }] },
];
const design = (press: unknown = { open: "m1" }) => {
  const d = pantry();
  const f = d.frames.find((x) => x.id === "add") as { x: number; y: number };
  ITEMS(press).forEach((it, i) => d.groups.push({ id: `g-${it.id}`, x: f.x + 16, y: f.y + 120 + i * 120, axis: "y", items: [it] }));
  return d;
};
const gen = (d: unknown) => generate(d as never, { target: "one", pageSize: 2 });
const screen = (f: Map<string, string>) => [...f].filter(([k]) => k.startsWith("screens/")).map(([, v]) => v).join("\n");

test("a part that a press opens is wrapped so it stays hidden, and the press opens it by id", () => {
  const { files, model } = gen(design());
  const s = screen(files);
  assert.deepEqual(model.overlays, ["m1"]);
  assert.match(s, /<Overlay part="m1">\s*<Menu /);
  assert.ok(!/<Overlay part="pop"/.test(s) && !/<Overlay part="sh"/.test(s), "parts nothing opens are drawn plainly");
  assert.match(s, /go\("open:m1"\)/);
  assert.ok(files.has("ui/Overlay.tsx") && files.has("ui/overlay.ts") && files.has("ui/Menu.tsx") && files.has("ui/Popover.tsx") && files.has("ui/Sheet.tsx"));
  assert.match(files.get("nav.ts")!, /openPart\(to\.slice\(5\)\)/);
});

test("a design that opens nothing has no overlay files, and its nav.ts is the one it had", () => {
  const { files } = gen(design(null));
  assert.ok(!files.has("ui/Overlay.tsx") && !files.has("ui/overlay.ts") && !/openPart/.test(files.get("nav.ts")!));
  assert.ok(![...gen(pantry()).files.keys()].some((k) => /Menu|Popover|Sheet|Overlay|overlay/.test(k)));
});

test("a menu entry goes to a screen", () => {
  const s = screen(gen(design()).files);
  assert.match(s, /<Menu part="m1" items=\{\[[^\]]*\]\} onTab=\{tabs\(\{"0":\["\/settings","fade"\]\}\)\}/);
});

test("the checker accepts a link that opens a dialog, menu, popover or sheet and refuses one that opens anything else", () => {
  assert.ok(validateDesign(design({ open: "sh" })).ok);
  assert.ok(validateDesign(design({ open: "pop" })).ok);
  const bad = validateDesign(design({ open: "more" }));
  assert.ok(!bad.ok && /names no screen or openable part/.test(JSON.stringify(bad)));
  assert.ok(!validateDesign(design({ open: "ghost" })).ok);
});

test("the editor lists what a press can open, stores it as { open }, and removes the link when that part is deleted", () => {
  let d = design(null) as unknown as Design;
  assert.deepEqual(slotsOf(locate(d, "more")!.item).map((s) => s.key), ["action"]);
  assert.deepEqual(openables(d).map((o) => o.id), ["open:detail-dialog", "open:m1", "open:pop", "open:sh"]);
  d = setLink(d, "more", "action", { to: "open:sh", transition: "slide" });
  assert.deepEqual(locate(d, "more")!.item.action, { open: "sh" });
  assert.deepEqual(linkAt(locate(d, "more")!.item, "action"), { to: "open:sh", transition: "none" });
  assert.ok(validateDesign(d).ok);
  d = setLink(d, "m1", "tab:1", { to: "open:sh", transition: "none" });
  d = deleteItem(d, "sh");
  assert.equal(locate(d, "more")!.item.action, undefined);
  assert.equal(locate(d, "m1")!.item.actions && (locate(d, "m1")!.item.actions as Record<string, unknown>)["tab:1"], undefined);
  assert.ok(validateDesign(d).ok, "no link is left pointing at the deleted part");
  assert.throws(() => setLink(d, "more", "action", { to: "open:sh", transition: "none" }), /no screen/);
});

test("menu, popover and sheet can be inserted, start with entries, and draw in the editor", () => {
  for (const k of ["menu", "popover", "sheet"]) assert.ok(INSERTABLE.includes(k), k);
  for (const k of ["menu", "sheet"]) {
    const d = insertItem(pantry() as unknown as Design, k, { frameId: "home" }).design;
    assert.equal(((d.groups.at(-1)!.items[0].tabs as unknown[]) ?? []).length, 3, k);
    assert.ok(validateDesign(d).ok, k);
  }
  const p = insertItem(pantry() as unknown as Design, "popover", { frameId: "home" }).design;
  assert.ok(validateDesign(p).ok);
});

test("a dialog that a press opens is hidden until then; one nothing opens is drawn as before", () => {
  const opened = screen(gen(design({ open: "detail-dialog" })).files);
  assert.match(opened, /<Overlay part="detail-dialog">\s*<Dialog /);
  assert.ok(!/<Overlay part="detail-dialog"/.test(screen(gen(design(null)).files)));
});
