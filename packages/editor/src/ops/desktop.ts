// The design's desktop window: its title and size, and the commands (menu entries with shortcuts) that go to a screen.
import { desktopProblems, MAX_COMMANDS, type Command } from "../../../screen2app/src/core/desktop.ts";
import { PHONE, WINDOWED } from "../../../screen2app/src/targets/one/native/desktop.ts";
import { clone } from "./find.ts";
import { isFlowed } from "./flow.ts";
import { largeFrame, screenFrames } from "./layouts.ts";
import type { Design } from "./types.ts";

export type DesktopBlock = { title?: string; size?: [number, number]; menu?: string; commands: Command[] };
export { MAX_COMMANDS };

export const desktopOf = (d: Design): DesktopBlock => {
  const b = (d.desktop ?? {}) as Partial<DesktopBlock>;
  return { ...(b.title ? { title: b.title } : {}), ...(b.size ? { size: b.size } : {}), ...(b.menu ? { menu: b.menu } : {}), commands: b.commands ?? [] };
};

/** the window a native build opens when the design sets no size: a window's for a design made for windows, else the phone's */
export const defaultSize = (d: Design): [number, number] => (screenFrames(d).some((f) => isFlowed(f) || largeFrame(d, f.id)) ? WINDOWED : PHONE);

/** the first of Mod+1 .. Mod+0, then Mod+Shift+1 .. Mod+Shift+0, that no command uses: more than the twelve a window may hold */
const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];
const freeShortcut = (cs: Command[]) => [...DIGITS.map((k) => `Mod+${k}`), ...DIGITS.map((k) => `Mod+Shift+${k}`)].find((s) => !cs.some((c) => c.shortcut === s))!;

function write(d: Design, f: (b: DesktopBlock) => DesktopBlock): Design {
  const next = clone(d);
  const b = f(desktopOf(next));
  const bad = desktopProblems(b, new Set([...screenFrames(next).map((s) => s.id)]));
  if (bad.length) throw new Error(bad[0].replace(/^desktop\.?/, ""));
  if (!b.title && !b.size && !b.menu && b.commands.length === 0) delete next.desktop;
  else next.desktop = { ...(b.title ? { title: b.title } : {}), ...(b.size ? { size: b.size } : {}), ...(b.menu ? { menu: b.menu } : {}), ...(b.commands.length ? { commands: b.commands } : {}) };
  return next;
}

/** set the title and/or size; an empty title or a `null` size goes back to the default */
export const setWindow = (d: Design, p: { title?: string; menu?: string; size?: [number, number] | null }): Design =>
  write(d, (b) => ({ ...b, ...("title" in p ? { title: p.title?.trim() || undefined } : {}), ...("menu" in p ? { menu: p.menu?.trim() || undefined } : {}), ...("size" in p ? { size: p.size ?? undefined } : {}) }));

export const addCommand = (d: Design): Design => write(d, (b) => {
  if (b.commands.length >= MAX_COMMANDS) throw new Error(`a window has at most ${MAX_COMMANDS} commands`);
  return { ...b, commands: [...b.commands, { label: "Go to screen", shortcut: freeShortcut(b.commands), to: screenFrames(d)[0]?.id ?? "back" }] };
});

export const setCommand = (d: Design, i: number, p: Partial<Command>): Design => write(d, (b) => {
  if (!b.commands[i]) throw new Error(`no command ${i}`);
  return { ...b, commands: b.commands.map((c, k) => (k === i ? { ...c, ...p } : c)) };
});

export const removeCommand = (d: Design, i: number): Design => write(d, (b) => ({ ...b, commands: b.commands.filter((_, k) => k !== i) }));
