// datePicker / timePicker drawn by One's own DateField (the system picker on iOS), in the same box as the kit's.
import * as UI from "one/ui";
import { useField } from "./Form.tsx";
import { c } from "./kit.ts";
import { FieldShell, type DateFieldProps } from "./DateField.tsx";

export function OneDateField(props: DateFieldProps) {
  const [value, setValue] = useField<Date | null>(props.part, null);
  return (
    <FieldShell {...props}>
      <UI.DateField aria-label={props.label} type={props.type === "time" ? "time" : "date"} value={value} onValueChange={setValue} style={{ flex: 1, minWidth: 0, border: "none", background: "transparent", color: c("onSurface"), fontSize: 16, padding: props.variant === "filled" ? "16px 0 0" : 0 }} />
    </FieldShell>
  );
}
