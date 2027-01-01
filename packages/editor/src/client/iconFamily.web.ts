import type { Fonts } from "./state.ts";

/** The icon font's name, as the page was told it (--icon-font-family); none means icons are drawn as words. */
export const iconFamily = (fonts: Fonts): string | null => fonts.iconFontFamily ?? null;
