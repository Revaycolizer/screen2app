// ui/Icon.tsx on a native build: the Android icon on Android, the web icon (the icon font) everywhere else.
import { header } from "../jsx.ts";

export const iconSwitch = (title: string): string => [
  header("icon: Android or web by platform", title),
  `import { Icon as IconWeb } from "./IconWeb.tsx";`,
  `import { Icon as IconAndroid } from "./IconAndroid.tsx";`,
  `export type { IconProps } from "./IconWeb.tsx";`,
  "",
  `export const Icon = process.env.ONE_PLATFORM === "android" ? IconAndroid : IconWeb;`,
].join("\n");
