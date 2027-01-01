// A component of the designer's own, as the editor draws it: a labelled box of its size with the values it was given.
// The real component runs in the exported app; drawing it here is a later step.
import { c, r, tag } from "../../../screen2app/src/targets/one/runtime/ui/kit.ts";

export type CustomBoxProps = { part: string; name: string; values: Record<string, string | number | boolean>; width: number; height: number };

const show = (v: string | number | boolean) => (typeof v === "string" ? `“${v}”` : String(v));

export function CustomBox({ part, name, values, width, height }: CustomBoxProps) {
  const set = Object.entries(values);
  return (
    <div {...tag(part)} data-custom={name} style={{ width, maxWidth: "100%", height, boxSizing: "border-box", border: `2px dashed ${c("primary")}`, borderRadius: r(12), padding: "6px 10px", display: "flex", flexDirection: "column", justifyContent: "center", gap: 2, overflow: "hidden", color: c("onSurface"), background: `color-mix(in srgb, ${c("primary")} 8%, transparent)` }}>
      <b style={{ fontSize: 14, lineHeight: "18px" }}>{name}</b>
      {set.length > 0 && <span style={{ fontSize: 12, lineHeight: "16px", color: c("onSurfaceVariant"), whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{set.map(([k, v]) => `${k} ${show(v)}`).join(" · ")}</span>}
    </div>
  );
}
