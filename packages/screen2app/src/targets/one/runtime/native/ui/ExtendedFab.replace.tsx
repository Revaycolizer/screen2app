// Android: the glyph does not inherit the button text colour, so it is passed down.
// extendedFab: a FAB with a label next to its icon.
import { Icon } from "./Icon.tsx";
import { r, resetButton, shadow, tag, variantStyle, type PartProps, type Press } from "./kit.ts";

export type ExtendedFabProps = PartProps & { label: string; icon?: string | null; variant?: string; onPress?: Press };

export function ExtendedFab({ part, label, icon, variant = "filled", onPress }: ExtendedFabProps) {
  return (
    <button
      {...tag(part)}
      type="button"
      onClick={onPress}
      style={{ ...resetButton, ...variantStyle(variant), height: 56, padding: "0 20px 0 16px", gap: 12, borderRadius: r(16), boxShadow: shadow.fab, fontSize: 16, fontWeight: 500, whiteSpace: "nowrap" }}
    >
      <Icon name={icon} color={variantStyle(variant).color} />
      {label}
    </button>
  );
}
