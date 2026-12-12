// listItem: leading icon in a tonal circle, label + supporting text, trailing icon or switch.
// In a connected run the outer corners round fully and the inner ones stay small.
import { Icon } from "./Icon.tsx";
import { SwitchTrack } from "./Switch.tsx";
import { c, ellipsis, runRadius, tag, type PartProps, type Press, type RunPos } from "./kit.ts";
import { useState } from "react";

export type ListItemProps = PartProps & {
  label: string;
  supporting?: string | null;
  icon?: string | null;
  icon2?: string | null;
  trailingSwitch?: boolean;
  checked?: boolean;
  pos?: RunPos;
  onPress?: Press;
};

export function ListItem({ part, label, supporting, icon, icon2, trailingSwitch, checked, pos = "single", onPress }: ListItemProps) {
  const [on, setOn] = useState(!!checked);
  const press = trailingSwitch ? () => setOn(!on) : onPress;
  return (
    <div
      {...tag(part)}
      role={press ? "button" : undefined}
      tabIndex={press ? 0 : undefined}
      aria-pressed={trailingSwitch ? on : undefined}
      onClick={press}
      onKeyDown={(e) => { if (press && (e.key === "Enter" || e.key === " ")) press(); }}
      style={{
        display: "flex", alignItems: "center", gap: 16, padding: "0 16px", height: 72, boxSizing: "border-box",
        width: "100%", background: c("surfaceContainerLow"), color: c("onSurface"),
        borderRadius: runRadius(pos, "y", 20, 4), cursor: press ? "pointer" : "default",
      }}
    >
      {icon && (
        <span style={{ width: 40, height: 40, borderRadius: 20, background: c("primaryContainer"), color: c("onPrimaryContainer"), display: "grid", placeItems: "center", flex: "0 0 auto" }}>
          <Icon name={icon} size={22} />
        </span>
      )}
      <span style={{ flex: 1, minWidth: 0 }}>
        {label && <span style={{ display: "block", fontSize: 16, lineHeight: "22px", ...ellipsis }}>{label}</span>}
        {supporting && <span style={{ display: "block", fontSize: 13, lineHeight: "20px", marginTop: 1, color: c("onSurfaceVariant"), ...ellipsis }}>{supporting}</span>}
      </span>
      {trailingSwitch ? <SwitchTrack on={on} /> : <Icon name={icon2} size={22} color={c("onSurfaceVariant")} />}
    </div>
  );
}
