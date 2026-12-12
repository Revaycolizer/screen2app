// loadingIndicator: the Material 3 Expressive shape-morphing indicator, as Canvas draws it (a shape at
// 79% of the box, optionally on a primaryContainer disc). Reduced motion shows the first shape, still.
import { useEffect, useRef } from "react";
import { c, tag, type PartProps } from "./kit.ts";
import { LoadingAnimator, prefersReducedMotion } from "./loadingAnim.ts";
import { morphedShape } from "./loadingShape.ts";

export type LoadingIndicatorProps = PartProps & { size?: number; contained?: boolean; label: string };

const outline = (morph: number, size: number): string =>
  morphedShape(morph).map(([x, y], i) => `${i === 0 ? "M" : "L"}${(x * size * 0.395).toFixed(2)} ${(y * size * 0.395).toFixed(2)}`).join("") + "Z";

export function LoadingIndicator({ part, size = 48, contained = false, label }: LoadingIndicatorProps) {
  const path = useRef<SVGPathElement>(null);
  const mid = size / 2;
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const anim = new LoadingAnimator();
    let raf = 0;
    const frame = (ts: number) => {
      anim.update(ts);
      path.current?.setAttribute("d", outline(anim.morph, size));
      path.current?.setAttribute("transform", `translate(${mid} ${mid}) rotate(${anim.rotation.toFixed(2)})`);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [size, mid]);
  return (
    <svg {...tag(part)} role="progressbar" aria-label={label} width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ display: "block", flex: "0 0 auto" }}>
      {contained && <circle cx={mid} cy={mid} r={mid} style={{ fill: c("primaryContainer") }} />}
      <path ref={path} d={outline(0, size)} transform={`translate(${mid} ${mid}) rotate(0)`} style={{ fill: contained ? c("onPrimaryContainer") : c("primary") }} />
    </svg>
  );
}
