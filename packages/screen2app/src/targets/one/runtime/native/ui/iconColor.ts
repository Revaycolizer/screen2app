// Android.Icon takes a colour value, not var(): map the web colour strings onto the theme tables.
import { useSyncExternalStore } from "react";

type Roles = Record<string, string>;
export type Palette = { light: Roles; dark: Roles };

const DARK = "(prefers-color-scheme: dark)";
export const isDark = (): boolean => typeof matchMedia === "function" && matchMedia(DARK).matches;

/** follows the system appearance while the app runs (the glyph colour is a plain value, not a var()) */
export function useDark(): boolean {
  const subscribe = (cb: () => void) => {
    if (typeof matchMedia !== "function") return () => {};
    const q = matchMedia(DARK);
    q.addEventListener("change", cb);
    return () => q.removeEventListener("change", cb);
  };
  return useSyncExternalStore(subscribe, isDark, () => false);
}

const HEX = /^#[0-9a-fA-F]{3,8}$/;
const ROLE = /^var\(--md-([a-zA-Z0-9-]+)\)$/;

/** hex passes, var(--md-<role>) reads the table, anything else (undefined, color-mix) is on-surface */
export function resolveColor(color: string | undefined, p: Palette, scheme: string, system: boolean = isDark()): string {
  const dark = scheme === "light" ? false : scheme === "dark" ? true : system;
  const table = dark ? p.dark : p.light;
  if (color && HEX.test(color)) return color;
  const role = color ? ROLE.exec(color.trim())?.[1] : undefined;
  return (role && table[role]) || table.onSurface;
}
