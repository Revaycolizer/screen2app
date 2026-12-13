// Android: the native choice control draws no arrow of its own, so a dropdown arrow sits beside it.
// select: exposed dropdown field over a native <select> (its own arrow), options from the design.
import { useField } from "./Form.tsx";
import { Icon } from "./Icon.tsx";
import { c, font, r, tag, type PartProps } from "./kit.ts";

export type SelectProps = PartProps & { label: string; options: string[]; selected?: number | null; supporting?: string | null; variant?: string };

export function Select({ part, label, options, selected, supporting, variant = "outlined" }: SelectProps) {
  const [value, setValue] = useField(part, selected === null || selected === undefined ? "" : options[selected] ?? "");
  const filled = variant === "filled";
  return (
    <label {...tag(part)} style={{ display: "block", width: "100%", color: c("onSurfaceVariant") }}>
      <span style={{
        display: "flex", alignItems: "center", height: 56, boxSizing: "border-box", padding: "0 12px 0 16px", position: "relative",
        background: filled ? c("surfaceContainerHighest") : c("surface"),
        border: filled ? "none" : `1px solid ${c("outline")}`, borderRadius: r(4),
      }}>
        <span style={{ flex: 1, display: "flex", flexDirection: "column" }}>
          <span style={{ fontSize: 12 }}>{label}</span>
          <select
            aria-label={label}
            value={value}
            onChange={(e) => setValue(e.currentTarget.value)}
            style={{ width: "100%", border: "none", outline: "none", background: "transparent", color: c("onSurface"), fontFamily: process.env.ONE_PLATFORM === "web" ? "inherit" : font, fontSize: 16, padding: 0 }}
          >
            {selected === null || selected === undefined ? <option value="" /> : null}
            {options.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </span>
        {process.env.ONE_PLATFORM !== "web" && <span aria-hidden="true" style={{ display: "flex", pointerEvents: "none" }}><Icon name="arrow_drop_down" color={c("onSurfaceVariant")} /></span>}
      </span>
      {supporting && <span style={{ display: "block", fontSize: 12, padding: "4px 16px 0" }}>{supporting}</span>}
    </label>
  );
}
