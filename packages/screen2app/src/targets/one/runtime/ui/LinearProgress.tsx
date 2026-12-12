// linearProgress: the Canvas bar (components/Loading.tsx): round-capped track and active stroke with a gap
// between them and a stop dot at the end of a determinate bar. `wavy` bends the active stroke into a
// sine (still, not animated); no value shows a still segment. Thickness 2..16dp, default 4.
import { c, tag, type PartProps } from "./kit.ts";

export type LinearProgressProps = PartProps & { value?: number | null; label: string; width?: number; wavy?: boolean; thickness?: number | null };

const GAP = 4;
const AMP = 3;
const WAVELENGTH = 40;

/** a line from x0 to x1 at height `mid`, bent into a sine of amplitude `amp` */
function line(x0: number, x1: number, mid: number, amp: number): string {
  if (x1 - x0 < 0.5) return "";
  const step = amp > 0 ? 2 : x1 - x0;
  let d = "";
  for (let x = x0; ; x += step) {
    const xx = Math.min(x, x1);
    d += `${d ? "L" : "M"}${xx.toFixed(2)} ${(mid + amp * Math.sin((2 * Math.PI * xx) / WAVELENGTH)).toFixed(2)}`;
    if (xx >= x1) return d;
  }
}

export function LinearProgress({ part, value, label, width = 320, wavy = false, thickness }: LinearProgressProps) {
  const t = Number.isInteger(thickness) && thickness! >= 2 && thickness! <= 16 ? thickness! : 4;
  const height = t + (wavy ? AMP * 2 : 0) + 2;
  const mid = height / 2;
  const inset = t / 2;
  const span = width - t;
  const determinate = value !== null && value !== undefined;
  const v = Math.min(100, Math.max(0, value ?? 35)) / 100;
  const end = inset + span * v;
  const trackFrom = v <= 0 ? inset : Math.min(inset + span - t, end + GAP + (t === 4 ? t / 2 : t));
  const stroke = { fill: "none", strokeWidth: t, strokeLinecap: "round" } as const;
  return (
    <div {...tag(part)} role="progressbar" aria-label={label} aria-valuenow={value ?? undefined} aria-valuemin={0} aria-valuemax={100} style={{ height: 24, width, maxWidth: "100%", display: "flex", alignItems: "center" }}>
      <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" style={{ display: "block" }}>
        <path d={line(trackFrom, inset + span, mid, 0)} style={{ ...stroke, stroke: c("secondaryContainer") }} />
        <path d={line(inset, end, mid, wavy && v >= 0.1 && v <= 0.95 ? AMP : 0)} style={{ ...stroke, stroke: c("primary") }} />
        {determinate && <circle cx={width - inset - t / 2} cy={mid} r={t / 2} style={{ fill: c("primary") }} />}
      </svg>
    </div>
  );
}
