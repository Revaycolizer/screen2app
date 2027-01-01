// The editor's desktop window: title, size and menu commands, edited in the design file.
import { test } from "node:test";
import assert from "node:assert/strict";
import { generate } from "../packages/screen2app/src/index.ts";
import { validateDesign } from "../packages/screen2app/src/core/validate.ts";
import { addCommand, defaultSize, desktopOf, removeCommand, setCommand, setWindow } from "../packages/editor/src/ops/desktop.ts";
import { addLarge } from "../packages/editor/src/ops/layouts.ts";
import type { Design } from "../packages/editor/src/ops/types.ts";
import { withFlow, pantry } from "./helpers/flow.ts";

const d0 = () => pantry() as unknown as Design;
const windowOf = (d: unknown) => /size: \[(\d+), (\d+)\]/.exec(generate(d as never, { target: "one", extra: { native: { platform: "android" } } }).files.get("routes/_desktop.ts")!)!.slice(1).map(Number);

test("a design with no desktop block has none, and setting then clearing everything removes the key", () => {
  assert.deepEqual(desktopOf(d0()), { commands: [] });
  let d = setWindow(d0(), { title: "Pantry Desk", size: [900, 640] });
  assert.deepEqual(d.desktop, { title: "Pantry Desk", size: [900, 640] });
  assert.ok(validateDesign(d).ok);
  d = setWindow(setWindow(d, { title: "  " }), { size: null });
  assert.equal(d.desktop, undefined);
});

test("the size the editor shows as the default is the one a native build opens at", () => {
  assert.deepEqual(defaultSize(d0()), windowOf(d0()));
  const large = addLarge(d0(), "home").design;
  assert.deepEqual(defaultSize(large), windowOf(large));
  const flowed = withFlow() as unknown as Design;
  assert.deepEqual(defaultSize(flowed), windowOf(flowed));
  assert.notDeepEqual(defaultSize(d0()), defaultSize(large));
  assert.deepEqual(windowOf(setWindow(d0(), { size: [800, 600] })), [800, 600]);
});

test("the menu's name is set, and put back to the default when emptied", () => {
  let d = setWindow(addCommand(d0()), { menu: "Pantry" });
  assert.equal(desktopOf(d).menu, "Pantry");
  assert.match(generate(d as never, { target: "one", extra: { native: { platform: "android" } } }).files.get("routes/_desktop.ts")!, /menu: \[\{ label: "Pantry"/);
  d = setWindow(d, { menu: " " });
  assert.equal(desktopOf(d).menu, undefined);
  assert.throws(() => setWindow(d, { menu: "x".repeat(31) }), /menu/);
});

test("a command is added with a free shortcut and the first screen, edited, and removed", () => {
  let d = addCommand(addCommand(d0()));
  const cs = desktopOf(d).commands;
  assert.deepEqual(cs.map((c) => c.shortcut), ["Mod+1", "Mod+2"]);
  assert.equal(cs[0].to, (d0().frames[0] as { id: string }).id);
  d = setCommand(d, 0, { label: "Add item", shortcut: "Mod+N", to: "add" });
  d = setCommand(d, 1, { to: "back" });
  assert.deepEqual(desktopOf(d).commands, [{ label: "Add item", shortcut: "Mod+N", to: "add" }, { label: "Go to screen", shortcut: "Mod+2", to: "back" }]);
  assert.ok(validateDesign(d).ok);
  d = removeCommand(removeCommand(d, 0), 0);
  assert.equal(d.desktop, undefined);
});

test("a bad edit is refused and says why, leaving the design as it was", () => {
  const d = addCommand(d0());
  assert.throws(() => setCommand(d, 0, { shortcut: "N" }), /start with one to three of/);
  assert.throws(() => setCommand(d, 0, { shortcut: "Mod+Q+" }), /the key must be|start with/);
  assert.throws(() => setCommand(d, 0, { label: "" }), /label/);
  assert.throws(() => setCommand(d, 0, { to: "nowhere" }), /names no screen/);
  assert.throws(() => setCommand(addCommand(d), 1, { shortcut: "Mod+1" }), /used by another command/);
  assert.throws(() => setCommand(d, 5, { label: "x" }), /no command 5/);
  assert.throws(() => setWindow(d0(), { size: [100, 100] }), /size/);
  assert.throws(() => setWindow(d0(), { size: [0, 600] }), /size/);
  let full = d0();
  for (let i = 0; i < 12; i++) full = addCommand(full);
  assert.throws(() => addCommand(full), /at most 12/);
  assert.equal(desktopOf(d).commands.length, 1, "the original is untouched");
});

test("a command goes to the screen it names in the generated app", () => {
  const d = setCommand(addCommand(d0()), 0, { label: "Add item", shortcut: "Mod+N", to: "add" });
  const files = generate(d as never, { target: "one", extra: { native: { platform: "android" } } }).files;
  assert.match(files.get("native/commands.tsx")!, /go\("\/add", "fade"\)/);
  assert.match(files.get("routes/_desktop.ts")!, /"Mod\+N"/);
});
