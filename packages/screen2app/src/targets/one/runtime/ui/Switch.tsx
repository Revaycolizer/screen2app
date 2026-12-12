// switch: a label with an M3 switch; also exports the bare track for list rows.
import { useField } from "./Form.tsx";
import { Icon } from "./Icon.tsx";
import { c, tag, type PartProps } from "./kit.ts";

export function SwitchTrack({ on }: { on: boolean }) {
  return (
    <span aria-hidden="true" style={{ width: 52, height: 32, borderRadius: 16, boxSizing: "border-box", flex: "0 0 auto", position: "relative", background: on ? c("primary") : c("surfaceContainerHighest"), border: on ? "none" : `2px solid ${c("outline")}` }}>
      <span style={{ position: "absolute", top: "50%", left: on ? 24 : 6, transform: "translateY(-50%)", width: on ? 24 : 16, height: on ? 24 : 16, borderRadius: 12, background: on ? c("onPrimary") : c("outline"), display: "grid", placeItems: "center", color: c("primary") }}>
        {on && <Icon name="check" size={16} />}
      </span>
    </span>
  );
}

export type SwitchProps = PartProps & { label: string; checked?: boolean; width?: number };

export function Switch({ part, label, checked, width }: SwitchProps) {
  const [on, setOn] = useField(part, !!checked);
  return (
    <button
      {...tag(part)}
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label || undefined}
      onClick={() => setOn(!on)}
      style={{ display: "flex", alignItems: "center", justifyContent: width ? "space-between" : "flex-start", gap: 16, height: 48, width: width ? "100%" : undefined, padding: 0, border: "none", background: "transparent", color: c("onSurface"), fontFamily: "inherit", fontSize: 16, cursor: "pointer" }}
    >
      <span>{label}</span>
      <SwitchTrack on={on} />
    </button>
  );
}
