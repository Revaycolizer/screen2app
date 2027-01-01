// native/palette.ts and routes/_layout.native.tsx. Android.Icon takes a colour value, not a var(),
// so the app gets the theme's roles as plain #rrggbb tables.
import { hasCommands } from "./desktop.ts";
import type { Model } from "../../../core/model.ts";
import { ROLES } from "../../../theme/scheme.ts";
import { header, lit } from "../jsx.ts";

const HEX = /^#[0-9a-f]{6}$/i;

export function paletteSource(model: Model): string {
  const t = model.theme;
  const table = (p: Record<string, string>) => [
    "{", ...ROLES.map((r) => { if (!HEX.test(p[r])) throw new Error(`theme color ${JSON.stringify(p[r])} is not #rrggbb`); return `    ${r}: ${lit(p[r].toLowerCase())},`; }), "  }",
  ].join("\n");
  return [
    header("the theme roles as plain colours, for Android.Icon", model.title),
    `export const scheme: "light" | "dark" | "both" = ${lit(t.modes)};`, "",
    `export const palette: { light: Record<string, string>; dark: Record<string, string> } = {`,
    `  light: ${table(t.light)},`, `  dark: ${table(t.dark)},`, "};",
  ].join("\n");
}

/** custom properties and light-dark() work on Android, so the web theme file is loaded as it is */
export const layoutSource = (model: Model): string => [
  header("native layout: the theme", model.title),
  `import { Slot } from "one";`, ...(hasCommands(model) ? [`import { DesktopCommands } from "../native/commands.tsx";`] : []), `import "../theme/theme.css";`, `import "../theme/icon-font.css";`, "",
  "export default function Layout() {", hasCommands(model) ? "  return <><DesktopCommands /><Slot /></>;" : "  return <Slot />;", "}",
].join("\n");
