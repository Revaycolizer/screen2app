// circularProgress: a ring drawn with a conic gradient (no SVG needed).
import { c, tag, type PartProps } from "./kit.ts";

export type CircularProgressProps = PartProps & { value?: number | null; size?: number; label: string };

export function CircularProgress({ part, value, size = 48, label }: CircularProgressProps) {
  const pct = value === null || value === undefined ? 30 : Math.max(0, Math.min(100, value));
  const ring = Math.max(3, Math.round(size / 12));
  return (
    <div
      {...tag(part)}
      role="progressbar"
      aria-label={label}
      aria-valuenow={value ?? undefined}
      style={{
        width: size, height: size, borderRadius: "50%",
        background: `conic-gradient(${c("primary")} ${pct}%, ${c("secondaryContainer")} 0)`,
        mask: `radial-gradient(farthest-side, transparent calc(100% - ${ring}px), ${c("primary")} calc(100% - ${ring}px))`,
      }}
    />
  );
}
