// The desktop window of a native build: its title and size (routes/_desktop.ts), and the commands the design
// declares (routes/_commands.ts, handled by native/commands.tsx), which One shows as menu entries with shortcuts.
import type { Model } from "../../../core/model.ts";
import { header, lit } from "../jsx.ts";

/** a design with a Large layout or containers is made for a window; a phone-only design opens at the phone's size */
export const WINDOWED: [number, number] = [1120, 760];
export const PHONE: [number, number] = [420, 860];

export const windowSize = (m: Model): [number, number] => m.desktop?.size ?? (m.screens.some((s) => s.large || s.flow) ? WINDOWED : PHONE);
export const hasCommands = (m: Model): boolean => (m.desktop?.commands.length ?? 0) > 0;

export const desktopSource = (m: Model): string => [
  header("desktop window: title and size", m.title),
  "import { defineDesktop } from 'one/desktop';", "",
  "export default defineDesktop({",
  `  windows: { main: { route: '/', title: ${lit(m.desktop?.title ?? m.title)}, size: [${windowSize(m).join(", ")}] } },`,
  "});",
].join("\n");

export const commandsSource = (m: Model): string => [
  header("desktop commands: menu entries and shortcuts", m.title),
  "import { defineCommands } from 'one';", "",
  "export default defineCommands({",
  ...m.desktop!.commands.map((c, i) => `  ${lit(`cmd.${i}`)}: { label: ${lit(c.label)}, shortcut: ${lit(c.shortcut)} },`),
  "});",
].join("\n");

/** the route a command opens: a screen's, or back */
const target = (m: Model, to: string) => (to === "back" ? "back" : m.screens.find((s) => s.id === to)?.route ?? "/");

export const hostSource = (m: Model): string => [
  header("desktop commands: each one goes to its screen", m.title),
  "import { useCommand } from 'one';", 'import { useGo } from "../nav.ts";', "",
  "export function DesktopCommands() {", "  const go = useGo();",
  ...m.desktop!.commands.map((c, i) => `  useCommand(${lit(`cmd.${i}`)}, () => go(${lit(target(m, c.to))}${c.to === "back" ? "" : ', "fade"'}));`),
  "  return null;", "}",
].join("\n");
