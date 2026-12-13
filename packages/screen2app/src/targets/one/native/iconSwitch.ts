// ui/Icon.tsx on a native build: the web icon on web, the Android icon elsewhere.
import { header } from "../jsx.ts";

export const iconSwitch = (title: string): string => [
  header("icon: web or Android by platform", title),
  `import { Icon as IconWeb } from "./IconWeb.tsx";`,
  `import { Icon as IconAndroid } from "./IconAndroid.tsx";`,
  `export type { IconProps } from "./IconWeb.tsx";`,
  "",
  `export const Icon = process.env.ONE_PLATFORM === "web" ? IconWeb : IconAndroid;`,
].join("\n");
