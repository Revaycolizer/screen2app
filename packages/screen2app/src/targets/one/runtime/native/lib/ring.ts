// Geometry of the circular progress ring: a stroked circle for the track and an svg arc for the value.
export type Ring = { pct: number; stroke: number; center: number; radius: number; arc: string };

const f = (n: number) => n.toFixed(2);

/** the arc starts at 12 o'clock and runs clockwise; "" for 0, two half arcs for 100 */
export function ringGeometry(value: number | null | undefined, size: number): Ring {
  const pct = value === null || value === undefined || !Number.isFinite(value) ? 30 : Math.max(0, Math.min(100, value));
  const stroke = Math.max(3, Math.round(size / 12));
  const center = size / 2;
  const radius = (size - stroke) / 2;
  const top = `M${f(center)} ${f(center - radius)}`;
  if (pct <= 0) return { pct, stroke, center, radius, arc: "" };
  if (pct >= 100) {
    return { pct, stroke, center, radius, arc: `${top}A${radius} ${radius} 0 1 1 ${f(center)} ${f(center + radius)}A${radius} ${radius} 0 1 1 ${f(center)} ${f(center - radius)}` };
  }
  const turn = (2 * Math.PI * pct) / 100;
  const x = center + radius * Math.sin(turn);
  const y = center - radius * Math.cos(turn);
  return { pct, stroke, center, radius, arc: `${top}A${radius} ${radius} 0 ${pct > 50 ? 1 : 0} 1 ${f(x)} ${f(y)}` };
}
