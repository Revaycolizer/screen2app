// radio: one option of a group; radios sharing `group` exclude each other (form value = label).
import { c, tag, type PartProps } from "./kit.ts";
import { useRadio } from "./useRadio.ts";

export type RadioProps = PartProps & { label: string; checked?: boolean; group: string };

export function Radio({ part, label, checked, group }: RadioProps) {
  const [on, pick] = useRadio(group, label, checked);
  return (
    <button
      {...tag(part)}
      type="button"
      role="radio"
      aria-checked={on}
      onClick={pick}
      style={{ display: "flex", alignItems: "center", gap: 12, height: 40, padding: "0 4px 0 10px", border: "none", background: "transparent", color: c("onSurface"), fontFamily: "inherit", fontSize: 16, cursor: "pointer" }}
    >
      <span aria-hidden="true" style={{ width: 20, height: 20, boxSizing: "border-box", borderRadius: 10, border: `2px solid ${on ? c("primary") : c("onSurfaceVariant")}`, display: "grid", placeItems: "center" }}>
        {on && <span style={{ width: 10, height: 10, borderRadius: 5, background: c("primary") }} />}
      </span>
      {label}
    </button>
  );
}
