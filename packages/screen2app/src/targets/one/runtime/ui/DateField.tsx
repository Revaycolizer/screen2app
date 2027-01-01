// datePicker / timePicker: the text field's look with the platform's own date or time input inside.
import { useField } from "./Form.tsx";
import { Icon } from "./Icon.tsx";
import { c, r, tag, type PartProps } from "./kit.ts";

export type DateFieldProps = PartProps & { label: string; supporting?: string | null; variant?: string; type?: "date" | "time" };

/** the outlined or filled box every field kind shares, so the One version can wrap its own input in the same look */
export function FieldShell({ part, label, supporting, variant = "outlined", type = "date", children }: DateFieldProps & { children: React.ReactNode }) {
  const filled = variant === "filled";
  return (
    <label {...tag(part)} style={{ display: "block", width: "100%", position: "relative", color: c("onSurfaceVariant") }}>
      <span data-field style={{ display: "flex", alignItems: "center", gap: 12, height: 56, boxSizing: "border-box", padding: "0 16px", position: "relative", background: filled ? c("surfaceContainerHighest") : c("surface"), border: filled ? "none" : `1px solid ${c("outline")}`, borderRadius: filled ? `${r(12)} ${r(12)} 0 0` : r(12) }}>
        {children}
        <Icon name={type === "time" ? "schedule" : "calendar_today"} color={c("onSurfaceVariant")} />
        {label && <span style={{ position: "absolute", left: 16, top: filled ? 8 : -9, fontSize: 12, lineHeight: "16px", color: c("primary"), background: filled ? "transparent" : c("surface"), padding: filled ? 0 : "0 4px" }}>{label}</span>}
        {filled && <span style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 2, background: c("primary") }} />}
      </span>
      {supporting && <span style={{ display: "block", fontSize: 12, padding: "4px 16px 0" }}>{supporting}</span>}
    </label>
  );
}

export function DateField(props: DateFieldProps) {
  const [value, setValue] = useField(props.part, "");
  return (
    <FieldShell {...props}>
      <input aria-label={props.label} type={props.type ?? "date"} value={value} onChange={(e) => setValue(e.currentTarget.value)} style={{ flex: 1, minWidth: 0, border: "none", outline: "none", background: "transparent", color: c("onSurface"), fontFamily: "inherit", fontSize: 16, padding: props.variant === "filled" ? "16px 0 0" : 0 }} />
    </FieldShell>
  );
}
