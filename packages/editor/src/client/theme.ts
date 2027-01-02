export type Theme = "light" | "dark";

const KEY = "screen2app-theme";

/** the stored choice if there is one, otherwise what the system asks for */
export const resolveTheme = (stored: string | null, prefersDark: boolean): Theme =>
  stored === "light" || stored === "dark" ? stored : prefersDark ? "dark" : "light";

export const initialTheme = (): Theme => {
  let stored: string | null = null;
  try { stored = localStorage.getItem(KEY); } catch { /* storage blocked: follow the system */ }
  return resolveTheme(stored, matchMedia("(prefers-color-scheme: dark)").matches);
};

export function applyTheme(t: Theme): void {
  const root = document.documentElement;
  if (root) root.dataset.theme = t;
  try { localStorage.setItem(KEY, t); } catch { /* not saved */ }
}

export const other = (t: Theme): Theme => (t === "dark" ? "light" : "dark");
