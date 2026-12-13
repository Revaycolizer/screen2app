// Android: error text, invalid border, keyboard type and accessibility come from fieldProps; web output stays as it was.
// One change applies on web too: onBlur is always forwarded to the input, so blur checks work in both builds.
// textField: outlined (label in the border notch) or filled (label inside, primary indicator),
// optional leading icon and helper text, as Canvas draws it.
import { useField } from "./Form.tsx";
import { Icon } from "./Icon.tsx";
import { c, font, r, tag, type PartProps } from "./kit.ts";
import { fieldProps } from "../native/fieldProps.ts";
import { lastField } from "../native/fieldorder.ts";

export type TextFieldProps = PartProps & { label: string; supporting?: string | null; /** error text; the design format carries none yet, so generated apps never pass it */ error?: string | null; icon?: string | null; variant?: string; inputMode?: string; onBlur?: () => void };

export function TextField({ part, label, supporting, error, icon, variant = "outlined", inputMode, onBlur }: TextFieldProps) {
  const [value, setValue] = useField(part, "");
  const web = process.env.ONE_PLATFORM === "web";
  const { hintId, hint, input, box, hintRole } = fieldProps({ part, error, supporting, inputMode, last: !web && !!lastField[part], native: !web });
  const filled = variant === "filled";
  return (
    <label {...tag(part)} style={{ display: "block", width: "100%", position: "relative", color: c("onSurfaceVariant") }}>
      <span data-field style={{
        display: "flex", alignItems: "center", gap: 12, height: 56, boxSizing: "border-box", padding: "0 16px", position: "relative",
        background: filled ? c("surfaceContainerHighest") : c("surface"),
        ...(filled ? { border: "none" } : web ? { border: `1px solid ${c("outline")}` } : { borderWidth: 1, borderStyle: "solid", borderColor: box.borderColor ?? c("outline") }),
        borderRadius: filled ? `${r(12)} ${r(12)} 0 0` : r(12),
      }}>
        <Icon name={icon} color={c("onSurfaceVariant")} />
        <input
          aria-label={label}
          {...input}
          value={value}
          onChange={(e) => setValue(e.currentTarget.value)}
          onBlur={onBlur}
          style={{ flex: 1, minWidth: 0, border: "none", outline: "none", background: "transparent", color: c("onSurface"), fontFamily: web ? "inherit" : font, fontSize: 16, padding: filled ? "16px 0 0" : 0 }}
        />
        {label && (
          <span style={{ position: "absolute", left: icon ? 52 : 16, top: filled ? 8 : -9, fontSize: 12, lineHeight: "16px", color: box.borderColor ?? c("primary"), background: filled ? "transparent" : c("surface"), padding: filled ? 0 : "0 4px", marginLeft: filled ? 0 : -4 }}>
            {label}
          </span>
        )}
        {filled && <span style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 2, background: box.borderColor ?? c("primary") }} />}
      </span>
      {hint && <span id={hintId} role={hintRole} aria-live={hintRole ? "polite" : undefined} style={{ display: "block", fontSize: 12, padding: "4px 16px 0", color: error ? c("error") : undefined }}>{hint}</span>}
    </label>
  );
}
