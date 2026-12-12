// radio: one option of a group; radios sharing `group` exclude each other (form value = label).
import { useEffect, useState } from "react";
import { useField } from "./Form.tsx";
import { c, tag, type PartProps } from "./kit.ts";

export type RadioProps = PartProps & { label: string; checked?: boolean; group: string };

const groups = new Map<string, Set<(label: string) => void>>();

export function Radio({ part, label, checked, group }: RadioProps) {
  const [, setGroupValue] = useField(group, checked ? label : "");
  const [on, setOn] = useState(!!checked);
  useEffect(() => {
    const set = groups.get(group) ?? new Set();
    groups.set(group, set);
    const listener = (picked: string) => setOn(picked === label);
    set.add(listener);
    return () => void set.delete(listener);
  }, [group, label]);
  const pick = () => {
    setGroupValue(label);
    for (const l of groups.get(group) ?? []) l(label);
  };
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
