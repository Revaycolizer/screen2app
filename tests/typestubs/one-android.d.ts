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
  type P = { style?: CSSProperties; children?: ReactNode; [k: string]: unknown };
  type Fn = (p: P) => ReactElement;
  // only what the generated runtime uses
  export const Switch: { Root: Fn; Thumb: Fn };
  export const Checkbox: { Root: Fn };
  export const Radio: { Root: Fn };
  export const RadioGroup: Fn;
  export const Slider: { Root: Fn; Control: Fn; Track: Fn; Thumb: Fn };
  export const Button: Fn;
  export const Input: Fn;
  export const Accordion: { Root: Fn; Item: Fn; Header: Fn; Trigger: Fn; Panel: Fn };
  export const Toolbar: { Root: Fn; Button: Fn };
}
