// textField, drawn with One's own Input (`one/ui`) in the kit's outlined or filled box.
import * as UI from "one/ui";
import { useField } from "./Form.tsx";
import { Icon } from "./Icon.tsx";
import { c, r, tag } from "./kit.ts";
import type { TextFieldProps } from "./TextField.tsx";

export function OneTextField({ part, label, supporting, error, icon, variant = "outlined" }: TextFieldProps) {
  const [value, setValue] = useField(part, "");
  const hint = error || supporting;
  const filled = variant === "filled";
  return (
    <label {...tag(part)} style={{ display: "block", width: "100%", position: "relative", color: c("onSurfaceVariant") }}>
      <span data-field style={{ display: "flex", alignItems: "center", gap: 12, height: 56, boxSizing: "border-box", padding: "0 16px", position: "relative", background: filled ? c("surfaceContainerHighest") : c("surface"), border: filled ? "none" : `1px solid ${c("outline")}`, borderRadius: filled ? `${r(12)} ${r(12)} 0 0` : r(12) }}>
        <Icon name={icon} color={c("onSurfaceVariant")} />
        <UI.Input aria-label={label} aria-invalid={error ? true : undefined} aria-describedby={hint ? `${part}-hint` : undefined} value={value} onValueChange={(v: string) => setValue(v)}
          style={{ flex: 1, minWidth: 0, border: "none", background: "transparent", color: c("onSurface"), fontSize: 16, padding: filled ? "16px 0 0" : 0 }} />
        {label && <span style={{ position: "absolute", left: icon ? 52 : 16, top: filled ? 8 : -9, fontSize: 12, lineHeight: "16px", color: c("primary"), background: filled ? "transparent" : c("surface"), padding: filled ? 0 : "0 4px", marginLeft: filled ? 0 : -4 }}>{label}</span>}
        {filled && <span style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 2, background: c("primary") }} />}
      </span>
      {hint && <span id={`${part}-hint`} style={{ display: "block", fontSize: 12, padding: "4px 16px 0", color: error ? c("error") : undefined }}>{hint}</span>}
    </label>
  );
}
