// checkbox: square box with a check mark and a label.
import { useField } from "./Form.tsx";
import { Icon } from "./Icon.tsx";
import { c, tag, type PartProps } from "./kit.ts";

export type CheckboxProps = PartProps & { label: string; checked?: boolean };

export function Checkbox({ part, label, checked }: CheckboxProps) {
  const [on, setOn] = useField(part, !!checked);
  return (
    <button
      {...tag(part)}
      type="button"
      role="checkbox"
      aria-checked={on}
      onClick={() => setOn(!on)}
      style={{ display: "flex", alignItems: "center", gap: 12, height: 40, padding: "0 4px 0 11px", border: "none", background: "transparent", color: c("onSurface"), fontFamily: "inherit", fontSize: 16, cursor: "pointer" }}
    >
      <span aria-hidden="true" style={{ width: 18, height: 18, boxSizing: "border-box", borderRadius: 2, display: "grid", placeItems: "center", background: on ? c("primary") : "transparent", border: on ? "none" : `2px solid ${c("onSurfaceVariant")}`, color: c("onPrimary") }}>
        {on && <Icon name="check" size={16} />}
      </span>
      {label}
    </button>
  );
}
