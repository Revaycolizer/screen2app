import { test } from "node:test";
import assert from "node:assert/strict";
import { COMMANDS, MENU } from "../packages/editor/src/client/windowCommands.ts";

const shortcuts = Object.entries(COMMANDS).map(([id, c]) => [id, c.shortcut] as const);

test("every menu entry is a declared command, and every command is in the menu", () => {
  const listed = MENU.flatMap((m) => m.items) as string[];
  for (const id of listed) assert.ok(id in COMMANDS, `${id} is in the menu but not declared`);
  assert.deepEqual([...listed].sort(), Object.keys(COMMANDS).sort());
});

test("no two commands share a shortcut", () => {
  const keys = shortcuts.map(([, s]) => s);
  assert.equal(new Set(keys).size, keys.length);
});

// A window has no "unless a text field has focus" rule: a bare letter or Delete would steal what the field types.
test("only Escape is a bare key: the rest need Ctrl (or Mod)", () => {
  for (const [id, s] of shortcuts) assert.ok(s === "Escape" || s.startsWith("Mod+"), `${id} uses ${s}`);
});
