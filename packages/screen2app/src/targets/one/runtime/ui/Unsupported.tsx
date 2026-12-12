// Fallback for kinds this kit does not draw yet: a dashed box of the design size naming the kind,
// so a missing part is visible in the app instead of silently dropped.
import { c, r, tag, type PartProps } from "./kit.ts";

export type UnsupportedProps = PartProps & { kind: string; label: string; width: number; height: number };

export function Unsupported({ part, kind, label, width, height }: UnsupportedProps) {
  return (
    <div
      {...tag(part)}
      data-unsupported={kind}
      role="note"
      style={{ width, maxWidth: "100%", height, boxSizing: "border-box", border: `2px dashed ${c("outline")}`, borderRadius: r(12), display: "grid", placeItems: "center", color: c("onSurfaceVariant"), fontSize: 12, textAlign: "center", padding: 4 }}
    >
      {kind}{label ? `: ${label}` : ""}
    </div>
  );
}
