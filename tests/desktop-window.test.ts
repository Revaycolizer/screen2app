// The desktop window: a title and size for every native build, and menu commands with shortcuts that go to a screen.
import { test } from "node:test";
import assert from "node:assert/strict";
import { generate } from "../packages/screen2app/src/index.ts";
import { shortcutProblem } from "../packages/screen2app/src/core/desktop.ts";
import { validateDesign } from "../packages/screen2app/src/core/validate.ts";
import { pantry } from "./helpers/flow.ts";

const NATIVE = { platform: "android" };
const design = (desktop?: unknown) => ({ ...pantry(), ...(desktop === undefined ? {} : { desktop }) });
const gen = (d: unknown, native: unknown = NATIVE) => generate(d as never, { target: "one", pageSize: 2, extra: native ? { native } : {} });
const problems = (d: unknown) => { const r = validateDesign(d); return r.ok ? "" : r.problems.join("\n"); };

test("every native build sets the window's title and size; a phone-only design opens at the phone's size", () => {
  const f = gen(design()).files.get("routes/_desktop.ts")!;
  assert.match(f, /title: "Pantry"/);
  assert.match(f, /size: \[420, 860\]/);
  assert.match(f, /import \{ defineDesktop \} from 'one\/desktop';/);
  assert.ok(!gen(design(), null).files.has("routes/_desktop.ts"), "a web build has none");
});

test("a design made for windows (containers or a Large layout) opens at a window's size", () => {
  assert.equal(gen(design()).model.screens.some((s) => s.large || s.flow), false);
  const d = design() as unknown as { frames: Record<string, unknown>[] };
  d.frames.push({ id: "home-large", name: "Home large", of: "home", size: "large", x: 0, y: 1100 });
  assert.equal(gen(d).model.screens.some((s) => s.large), true);
  assert.match(gen(d).files.get("routes/_desktop.ts")!, /size: \[1120, 760\]/);
});

test("the design sets the title and size, and the commands become a menu with shortcuts that go to screens", () => {
  const d = design({ title: "Pantry Desk", size: [900, 640], menu: "Pantry", commands: [{ label: "Add item", shortcut: "Mod+N", to: "add" }, { label: "Go back", shortcut: "Alt+Left", to: "back" }] });
  const { files } = gen(d);
  const w = files.get("routes/_desktop.ts")!;
  assert.match(w, /title: "Pantry Desk", size: \[900, 640\]/);
  assert.match(w, /"cmd\.0": \{ label: "Add item", shortcut: "Mod\+N" \}/);
  assert.match(w, /"cmd\.1": \{ label: "Go back", shortcut: "Alt\+Left" \}/);
  assert.match(w, /menu: \[\{ label: "Pantry", items: \["cmd\.0", "cmd\.1"\] \}\]/);
  assert.ok(!files.has("routes/_commands.ts"), "One reads a menu's commands from this file, so they are not written twice");
  const h = files.get("native/commands.tsx")!;
  assert.match(h, /useCommand\("cmd\.0", \(\) => go\("\/add", "fade"\)\);/);
  assert.match(h, /useCommand\("cmd\.1", \(\) => go\("back"\)\);/);
  assert.match(files.get("routes/_layout.native.tsx")!, /<DesktopCommands \/><Slot \/>/);
  assert.ok(validateDesign(d).ok);
});

test("the menu is called Go unless the design names it", () => {
  assert.match(gen(design({ commands: [{ label: "A", shortcut: "Mod+N", to: "add" }] })).files.get("routes/_desktop.ts")!, /menu: \[\{ label: "Go"/);
});

test("without commands there is no menu, no command file and the native layout is the one it was", () => {
  const { files } = gen(design({ title: "Only a title" }));
  assert.ok(!files.has("native/commands.tsx") && !/menu:|commands:/.test(files.get("routes/_desktop.ts")!));
  assert.match(files.get("routes/_layout.native.tsx")!, /return <Slot \/>;/);
  assert.ok(!/DesktopCommands/.test(files.get("routes/_layout.native.tsx")!));
});

test("the checker names each problem in the desktop block", () => {
  assert.match(problems(design({ title: "" })), /desktop\.title/);
  assert.match(problems(design({ size: [100, 600] })), /desktop\.size/);
  assert.match(problems(design({ size: [900] })), /desktop\.size/);
  assert.match(problems(design({ menu: "" })), /desktop\.menu/);
  const cmd = (over: object) => design({ commands: [{ label: "A", shortcut: "Mod+N", to: "add", ...over }] });
  assert.match(problems(cmd({ label: "" })), /label/);
  assert.match(problems(cmd({ to: "nowhere" })), /names no screen/);
  assert.match(problems(cmd({ shortcut: "N" })), /start with one to three of/);
  assert.match(problems(cmd({ shortcut: "Mod+Mod+N" })), /each once/);
  assert.match(problems(cmd({ shortcut: "Mod+nn" })), /the key must be/);
  assert.match(problems(design({ commands: [{ label: "A", shortcut: "Mod+N", to: "add" }, { label: "B", shortcut: "Mod+N", to: "home" }] })), /used by another command/);
  assert.match(problems(design({ commands: Array.from({ length: 13 }, (_, i) => ({ label: `C${i}`, shortcut: `Mod+F${(i % 12) + 1}`, to: "add" })) })), /at most 12/);
  assert.match(problems(design("window")), /desktop: must be an object/);
});

test("shortcuts: the forms One reads are accepted", () => {
  for (const s of ["Mod+N", "Mod+,", "Mod+Shift+P", "Alt+Left", "Ctrl+F5", "Mod+1", "Mod+Alt+Shift+K".replace("Alt+", "")]) assert.equal(shortcutProblem(s), null, s);
  for (const s of ["", "Mod", "Mod+", "Mod+F13", "Win+N", "Mod+N+M"]) assert.notEqual(shortcutProblem(s), null, s);
});
