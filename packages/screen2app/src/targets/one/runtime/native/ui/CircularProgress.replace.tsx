// Android: the conic gradient and the mask are not drawn, so the ring is an svg circle and arc.
import { ringGeometry } from "../native/ring.ts";
import { c, tag, type PartProps } from "./kit.ts";

export type CircularProgressProps = PartProps & { value?: number | null; size?: number; label: string };

export function CircularProgress({ part, value, size = 48, label }: CircularProgressProps) {
  const pct = value === null || value === undefined ? 30 : Math.max(0, Math.min(100, value));
  const ring = Math.max(3, Math.round(size / 12));
  const g = ringGeometry(value, size);
  const stroke = { fill: "none", strokeWidth: g.stroke } as const;
  const web = process.env.ONE_PLATFORM === "web";
  return (
    <div
      {...tag(part)}
      role="progressbar"
      aria-label={label}
      aria-valuenow={value ?? undefined}
      style={{
        width: size, height: size, borderRadius: "50%",
        background: web ? `conic-gradient(${c("primary")} ${pct}%, ${c("secondaryContainer")} 0)` : undefined,
        mask: web ? `radial-gradient(farthest-side, transparent calc(100% - ${ring}px), ${c("primary")} calc(100% - ${ring}px))` : undefined,
      }}
    >
      {!web && (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ display: "block" }}>
          <circle cx={g.center} cy={g.center} r={g.radius} style={{ ...stroke, stroke: c("secondaryContainer") }} />
          {g.arc !== "" && <path d={g.arc} style={{ ...stroke, stroke: c("primary") }} />}
        </svg>
      )}
    </div>
  );
}
