// switch, drawn by One's own control (`one/ui`) and skinned from the theme so it looks like the kit's Switch.
import * as UI from "one/ui";
import { useField } from "./Form.tsx";
import { Icon } from "./Icon.tsx";
import { c, tag } from "./kit.ts";
import type { SwitchProps } from "./Switch.tsx";

export function OneSwitch({ part, label, checked, width }: SwitchProps) {
  const [on, setOn] = useField(part, !!checked);
  return (
    <div {...tag(part)} style={{ display: "flex", alignItems: "center", justifyContent: width ? "space-between" : "flex-start", gap: 16, height: 48, width: width ? "100%" : undefined, color: c("onSurface"), fontSize: 16 }}>
      <span>{label}</span>
      <UI.Switch.Root checked={on} onCheckedChange={setOn} aria-label={label || undefined} style={{ width: 52, height: 32, borderRadius: 16, boxSizing: "border-box", flex: "0 0 auto", position: "relative", backgroundColor: on ? c("primary") : c("surfaceContainerHighest"), border: on ? "none" : `2px solid ${c("outline")}` }}>
        <UI.Switch.Thumb style={{ position: "absolute", top: on ? 4 : 6, left: on ? 24 : 6, width: on ? 24 : 16, height: on ? 24 : 16, borderRadius: 12, backgroundColor: on ? c("onPrimary") : c("outline"), display: "grid", placeItems: "center", color: c("primary") }}>{on && <Icon name="check" size={16} />}</UI.Switch.Thumb>
      </UI.Switch.Root>
    </div>
  );
}
