declare module "one/android" {
  import type { ReactElement } from "react";
  type IconProps = {
    name: string;
    size?: number;
    filled?: boolean;
    style?: { width?: number; height?: number };
    composeStyle?: { foregroundColor?: string };
  };
  export const Android: { Icon: (props: IconProps) => ReactElement | null };
}
declare module "one" {
  export function useSafeAreaInsets(): { top: number; right: number; bottom: number; left: number };
}
