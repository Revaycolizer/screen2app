import type { Fonts } from "./state.ts";

/** The font embedded in the window (one/icon-font.css), unless the editor was started with another. */
export const iconFamily = (fonts: Fonts): string => fonts.iconFontFamily ?? "Material Symbols Outlined";
