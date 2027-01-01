// The desktop window of a native build (routes/_desktop.ts): its title and size, and the design's commands as a menu bar
// with shortcuts. One reads a menu's entries from the commands declared in this same file, so they live here.
// native/commands.tsx handles each command.
import type { Model } from "../../../core/model.ts";
import { header, lit } from "../jsx.ts";

/** a design with a Large layout or containers is made for a window; a phone-only design opens at the phone's size */
export const WINDOWED: [number, number] = [1120, 760];
export const PHONE: [number, number] = [420, 860];
export const MENU_NAME = "Go";

export const windowSize = (m: Model): [number, number] => m.desktop?.size ?? (m.screens.some((s) => s.large || s.flow) ? WINDOWED : PHONE);
export const hasCommands = (m: Model): boolean => (m.desktop?.commands.length ?? 0) > 0;
const id = (i: number) => `cmd.${i}`;

export const desktopSource = (m: Model): string => [
  header("desktop window: title, size and menu", m.title),
  "import { defineDesktop } from 'one/desktop';", "",
  "export default defineDesktop({",
  `  windows: { main: { route: '/', title: ${lit(m.desktop?.title ?? m.title)}, size: [${windowSize(m).join(", ")}] } },`,
  ...(hasCommands(m) ? [
    "  commands: {", ...m.desktop!.commands.map((c, i) => `    ${lit(id(i))}: { label: ${lit(c.label)}, shortcut: ${lit(c.shortcut)} },`), "  },",
    `  menu: [{ label: ${lit(m.desktop?.menu ?? MENU_NAME)}, items: [${m.desktop!.commands.map((_, i) => lit(id(i))).join(", ")}] }],`,
  ] : []),
  "});",
].join("\n");

/** the route a command opens: a screen's, or back */
const target = (m: Model, to: string) => (to === "back" ? "back" : m.screens.find((s) => s.id === to)?.route ?? "/");

export const hostSource = (m: Model): string => [
  header("desktop commands: each one goes to its screen", m.title),
  "import { useCommand } from 'one';", 'import { useGo } from "../nav.ts";', "",
  "export function DesktopCommands() {", "  const go = useGo();",
  ...m.desktop!.commands.map((c, i) => `  useCommand(${lit(id(i))}, () => go(${lit(target(m, c.to))}${c.to === "back" ? "" : ', "fade"'}));`),
  "  return null;", "}",
].join("\n");
