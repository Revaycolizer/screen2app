import type { Palette } from "../theme/scheme.ts";

export type ThemeModel = {
  modes: "both" | "light" | "dark";
  light: Palette;
  dark: Palette;
  contrast: string;
  shape: "square" | "rounded" | "full";
  font: "roboto" | "robotoFlex" | "robotoSerif" | "system";
  motion: "standard" | "expressive";
  emphasized: boolean;
};
