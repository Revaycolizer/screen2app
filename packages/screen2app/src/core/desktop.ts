// The desktop window of an app: its title and size, and the commands (menu entries with shortcuts) that go to a screen.
// Neutral data: no target code here.
export type Command = { label: string; shortcut: string; to: string };
export type Desktop = { title?: string; size?: [number, number]; menu?: string; commands: Command[] };

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
export const MAX_COMMANDS = 12;
const MODS = ["Mod", "Ctrl", "Alt", "Shift"];
const KEY = /^([A-Z0-9,.\/;'\[\]=-]|F([1-9]|1[0-2])|Left|Right|Up|Down|Enter|Escape|Tab)$/;

/** what is wrong with a shortcut like `Mod+N` (modifiers, then one key), or null; `Mod` is Command on a Mac, Control on Linux */
export function shortcutProblem(s: unknown): string | null {
  if (typeof s !== "string" || s === "") return "needs a shortcut like Mod+N";
  const parts = s.split("+");
  const key = parts.pop() ?? "";
  if (parts.length === 0 || parts.length > 3 || new Set(parts).size !== parts.length || !parts.every((m) => MODS.includes(m))) return `"${s}": start with one to three of ${MODS.join(", ")}, each once (Mod+N, Mod+Shift+P)`;
  return KEY.test(key) ? null : `"${s}": the key must be a capital letter, a digit, a punctuation key, F1 to F12, or Left, Right, Up, Down, Enter, Escape or Tab`;
}

/** problems with the `desktop` block; `screens` are the screen ids a command may go to */
export function desktopProblems(raw: unknown, screens: Set<string>): string[] {
  if (raw === undefined) return [];
  if (!isObj(raw)) return ["desktop: must be an object"];
  const out: string[] = [];
  if (raw.title !== undefined && !(typeof raw.title === "string" && raw.title.trim() !== "" && raw.title.length <= 80)) out.push("desktop.title: must be text of 1 to 80 characters");
  const s = raw.size;
  if (s !== undefined && !(Array.isArray(s) && s.length === 2 && s.every((n) => Number.isInteger(n) && n >= 240 && n <= 4000))) out.push("desktop.size: needs [width, height], whole numbers between 240 and 4000");
  if (raw.menu !== undefined && !(typeof raw.menu === "string" && raw.menu.trim() !== "" && raw.menu.length <= 30)) out.push("desktop.menu: must be text of 1 to 30 characters");
  if (raw.commands === undefined) return out;
  if (!Array.isArray(raw.commands) || raw.commands.length > MAX_COMMANDS) return [...out, `desktop.commands: a list of at most ${MAX_COMMANDS}`];
  const seen = new Set<string>();
  raw.commands.forEach((c, i) => {
    const at = `desktop.commands[${i}]`;
    if (!isObj(c)) return void out.push(`${at}: must be an object`);
    if (typeof c.label !== "string" || c.label.trim() === "" || c.label.length > 40) out.push(`${at}.label: must be text of 1 to 40 characters`);
    const sp = shortcutProblem(c.shortcut);
    if (sp) out.push(`${at}.shortcut ${sp}`);
    else if (seen.has(String(c.shortcut))) out.push(`${at}.shortcut: ${String(c.shortcut)} is used by another command`);
    else seen.add(String(c.shortcut));
    if (typeof c.to !== "string" || !(c.to === "back" || screens.has(c.to))) out.push(`${at}.to: names no screen`);
  });
  return out;
}

/** the block as the model holds it; `null` when the design has none */
export function desktopOf(raw: unknown): Desktop | null {
  if (!isObj(raw)) return null;
  const cs = Array.isArray(raw.commands) ? raw.commands.filter(isObj).map((c) => ({ label: String(c.label), shortcut: String(c.shortcut), to: String(c.to) })) : [];
  return { ...(typeof raw.title === "string" ? { title: raw.title } : {}), ...(typeof raw.menu === "string" ? { menu: raw.menu } : {}), ...(Array.isArray(raw.size) ? { size: [Number(raw.size[0]), Number(raw.size[1])] as [number, number] } : {}), commands: cs };
}
