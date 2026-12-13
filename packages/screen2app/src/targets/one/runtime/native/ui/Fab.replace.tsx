// Android: the glyph does not inherit the button's text colour, so it is passed down.
// fab: floating action button, 40 / 56 / 96 dp.
import { Icon } from "./Icon.tsx";
import { iconName, r, resetButton, shadow, tag, variantStyle, type PartProps, type Press } from "./kit.ts";

export type FabProps = PartProps & { icon: string | null; label?: string; size?: number; variant?: string; onPress?: Press };

export function Fab({ part, icon, label, size = 56, variant = "filled", onPress }: FabProps) {
  const corner = size >= 96 ? 28 : size <= 40 ? 12 : 16;
  return (
    <button
      {...tag(part)}
      type="button"
      aria-label={label || iconName(icon) || "action"}
      onClick={onPress}
      style={{ ...resetButton, ...variantStyle(variant), width: size, height: size, padding: 0, borderRadius: r(corner), boxShadow: shadow.fab }}
    >
      <Icon name={icon} size={size >= 96 ? 36 : 24} color={variantStyle(variant).color} />
    </button>
  );
}
