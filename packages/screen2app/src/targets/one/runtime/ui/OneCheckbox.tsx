// checkbox, drawn by One's own control (`one/ui`) and skinned from the theme so it looks like the kit's Checkbox.
import * as UI from "one/ui";
import { useField } from "./Form.tsx";
import { Icon } from "./Icon.tsx";
import { c, tag } from "./kit.ts";
import type { CheckboxProps } from "./Checkbox.tsx";

export function OneCheckbox({ part, label, checked }: CheckboxProps) {
  const [on, setOn] = useField(part, !!checked);
  return (
    <UI.Checkbox.Root {...tag(part)} checked={on} onCheckedChange={setOn} style={{ display: "flex", alignItems: "center", gap: 12, height: 40, padding: "0 4px 0 11px", border: "none", background: "transparent", color: c("onSurface"), fontFamily: "inherit", fontSize: 16, cursor: "pointer" }}>
      <span aria-hidden="true" style={{ width: 18, height: 18, boxSizing: "border-box", borderRadius: 2, display: "grid", placeItems: "center", background: on ? c("primary") : "transparent", border: on ? "none" : `2px solid ${c("onSurfaceVariant")}`, color: c("onPrimary") }}>
        {on && <Icon name="check" size={16} />}
      </span>
      {label}
    </UI.Checkbox.Root>
  );
}
