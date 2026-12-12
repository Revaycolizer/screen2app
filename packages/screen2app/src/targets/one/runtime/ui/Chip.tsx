// chip: filter chip; checked shows a check mark and the tonal fill. Toggles locally.
import { useState } from "react";
import { Icon } from "./Icon.tsx";
import { c, r, resetButton, runRadius, tag, type PartProps, type Press, type RunPos } from "./kit.ts";

export type ChipProps = PartProps & { label: string; icon?: string | null; checked?: boolean; variant?: string; pos?: RunPos; onPress?: Press };

export function Chip({ part, label, icon, checked, variant, pos = "single", onPress }: ChipProps) {
  const [on, setOn] = useState(!!checked);
  const look = on
    ? { background: c("secondaryContainer"), color: c("onSecondaryContainer"), border: "none" }
    : variant === "outlined"
      ? { background: "transparent", color: c("onSurfaceVariant"), border: `1px solid ${c("outlineVariant")}` }
      : { background: c("surfaceContainerLow"), color: c("onSurfaceVariant"), border: "none" };
  return (
    <button
      {...tag(part)}
      type="button"
      aria-pressed={on}
      onClick={() => { setOn(!on); onPress?.(); }}
      style={{ ...resetButton, ...look, height: 32, padding: "0 16px 0 8px", gap: 8, fontSize: 14, fontWeight: 500, borderRadius: pos === "single" ? r(8) : runRadius(pos, "x", 16, 4), whiteSpace: "nowrap" }}
    >
      <Icon name={on ? "check" : icon} size={18} />
      {label}
    </button>
  );
}
