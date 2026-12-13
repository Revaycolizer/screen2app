// Android: the glyph does not inherit the button text colour, so it is passed down.
// iconButton: 48dp round icon-only button in any variant.
import { Icon } from "./Icon.tsx";
import { iconName, resetButton, runRadius, tag, variantStyle, type PartProps, type Press, type RunPos } from "./kit.ts";

export type IconButtonProps = PartProps & { icon: string | null; variant?: string; pos?: RunPos; onPress?: Press };

export function IconButton({ part, icon, variant = "filled", pos = "single", onPress }: IconButtonProps) {
  return (
    <button
      {...tag(part)}
      type="button"
      aria-label={iconName(icon) || "button"}
      onClick={onPress}
      style={{ ...resetButton, ...variantStyle(variant), width: 48, height: 48, padding: 0, borderRadius: runRadius(pos, "x", 24, 8) }}
    >
      <Icon name={icon} color={variantStyle(variant).color} />
    </button>
  );
}
