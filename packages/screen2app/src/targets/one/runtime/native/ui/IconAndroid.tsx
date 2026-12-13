// Material Symbols icon drawn by the bundled font on Android (no network, no ligature text).
import { Android } from "one/android";
import { palette, scheme } from "../native/palette.ts";
import { IconGuard } from "./IconGuard.tsx";
import { resolveColor, useDark } from "./iconColor.tsx";

export type IconProps = { name: string | null | undefined; size?: number; fill?: boolean; color?: string };

export function Icon({ name, size = 24, fill = false, color }: IconProps) {
  const dark = useDark();
  if (!name) return null;
  return (
    <IconGuard key={name} size={size}>
      <Android.Icon
        name={name}
        size={size}
        filled={fill}
        style={{ width: size, height: size }}
        composeStyle={{ foregroundColor: resolveColor(color, palette, scheme, dark) }}
      />
    </IconGuard>
  );
}
