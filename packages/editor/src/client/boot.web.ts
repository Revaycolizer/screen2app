// Start-up on the web: the stored or system theme is on the page before anything is drawn (the same as main.tsx does).
import { applyTheme, initialTheme } from "./theme.ts";

if (typeof document !== "undefined") applyTheme(initialTheme());
