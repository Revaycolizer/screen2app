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

declare module "one/ui" {
  import type { CSSProperties, ReactElement, ReactNode } from "react";
  type Part = { style?: CSSProperties; children?: ReactNode };
  // only what the generated runtime uses: the headless Switch
  export const Switch: {
    Root: (p: Part & { checked?: boolean; onCheckedChange?: (checked: boolean) => void; "aria-label"?: string }) => ReactElement;
    Thumb: (p: Part) => ReactElement;
  };
  export const DateField: (p: Part & { type?: "date" | "time"; value?: Date | null; onValueChange?: (v: Date | null) => void; "aria-label"?: string }) => ReactElement;
}
