import { One } from "one";
import type { Theme } from "./theme.ts";

const KEY = "screen2app-theme";

/** The theme in a phone or desktop window: the saved choice (One.Storage), light until one is made. */
export const loadTheme = (): Theme => (One.Storage.getItem(KEY) === "dark" ? "dark" : "light");
export const saveTheme = (t: Theme): void => One.Storage.setItem(KEY, t);
