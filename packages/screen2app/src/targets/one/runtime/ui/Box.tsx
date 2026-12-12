// box: a plain container, or (checked) a bottom sheet with a drag handle and top corners.
import { useState } from "react";
import { useModal } from "./useModal.ts";
import { c, r, tag, type PartProps } from "./kit.ts";

export type BoxProps = PartProps & {
  sheet?: boolean;
  /** spans the whole screen width */
  full?: boolean;
  width?: number;
  height?: number;
  fill?: string | null;
  radiusTop?: number | null;
  radiusBottom?: number | null;
  label?: string;
};

export function Box({ part, sheet, full, width = 412, height = 220, fill, radiusTop, radiusBottom, label }: BoxProps) {
  const [open, setOpen] = useState(true);
  const ref = useModal<HTMLDivElement>(!!sheet && open, () => setOpen(false));
  if (sheet && !open) return null;
  const top = radiusTop ?? (sheet ? 28 : 12);
  const bottom = radiusBottom ?? (sheet ? 0 : 12);
  return (
    <div
      {...tag(part)}
      ref={sheet ? ref : undefined}
      role={sheet ? "dialog" : undefined}
      aria-modal={sheet ? true : undefined}
      tabIndex={sheet ? -1 : undefined}
      aria-label={sheet ? label || "sheet" : undefined}
      style={{
        width: full ? "100%" : width, height, boxSizing: "border-box",
        background: c(fill ?? "surfaceContainerLow"),
        borderRadius: `${r(top)} ${r(top)} ${r(bottom)} ${r(bottom)}`,
        display: "flex", justifyContent: "center",
      }}
    >
      {sheet && <span aria-hidden="true" style={{ width: 32, height: 4, borderRadius: 2, marginTop: 16, background: c("onSurfaceVariant"), opacity: 0.4 }} />}
    </div>
  );
}
