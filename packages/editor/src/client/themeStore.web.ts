import { applyTheme, initialTheme, type Theme } from "./theme.ts";

/** The theme on the web: the stored or system choice, kept on the page and in localStorage. */
export const loadTheme = (): Theme => (document.documentElement.dataset.theme as Theme) ?? initialTheme();
export const saveTheme = (t: Theme): void => applyTheme(t);
