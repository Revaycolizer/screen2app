// map: a stylised city as Canvas draws it (blocks on a light ground, two roads and a river, one pin),
// as an inline SVG filled with theme roles. There is no live map: a real one needs a service.
import { c, r, tag, type PartProps } from "./kit.ts";

export type MapArtProps = PartProps & { width?: number; height?: number; label: string };

const BLOCKS = [[20, 20, 90, 60], [130, 20, 110, 60], [260, 20, 120, 60], [20, 100, 90, 70], [130, 100, 60, 70], [210, 100, 170, 70], [20, 190, 60, 40], [300, 200, 80, 30]];
const ROADS = "M0 90 H400 M110 0 V300 M250 0 V300";
const fill = (role: string, opacity?: number) => ({ style: { fill: c(role) }, opacity });
const line = (role: string, w: number, opacity?: number) => ({ style: { stroke: c(role), strokeWidth: w, fill: "none" }, opacity });

export function MapArt({ part, width = 380, height = 285, label }: MapArtProps) {
  return (
    <div {...tag(part)} role="img" aria-label={label} style={{ position: "relative", width, maxWidth: "100%", height, overflow: "hidden", borderRadius: r(20), background: c("surfaceContainerLow") }}>
      <svg width="100%" height="100%" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style={{ position: "absolute", inset: 0 }}>
        <rect width="400" height="300" {...fill("surfaceContainerLow")} />
        <path d="M-20 210 C 80 170, 140 260, 240 220 S 380 150, 430 190 L 430 240 C 380 200, 300 260, 240 250 S 120 230, -20 250 Z" {...fill("primaryContainer", 0.6)} />
        {BLOCKS.map(([x, y, w, h]) => <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} rx={6} {...fill("surfaceContainerHighest")} />)}
        <path d={ROADS} {...line("surface", 10)} />
        <path d={ROADS} {...line("outlineVariant", 1, 0.6)} />
        <g transform="translate(200 150)">
          <path d="M0 24 C -14 6, -20 -2, -20 -12 A 20 20 0 0 1 20 -12 C 20 -2, 14 6, 0 24 Z" {...fill("primary")} />
          <circle cx="0" cy="-12" r="7" {...fill("onPrimary")} />
        </g>
      </svg>
    </div>
  );
}
