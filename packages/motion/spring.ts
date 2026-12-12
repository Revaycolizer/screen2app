// A damped spring sampled into a CSS linear() easing, so CSS can play it (no JS per frame).
const pos = (t: number, k: number, c: number, m: number): number => {
  const w0 = Math.sqrt(k / m);
  const z = c / (2 * Math.sqrt(k * m));
  if (z < 1) {
    const wd = w0 * Math.sqrt(1 - z * z);
    return 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + ((z * w0) / wd) * Math.sin(wd * t));
  }
  return 1 - (1 + w0 * t) * Math.exp(-w0 * t);
};

const fmt = (v: number): string => String(Math.round(v * 100) / 100 || 0);

/** `css`: linear(...) with `samples` points; `ms`: time until the spring stays within 0.2% of rest */
export function springEasing(stiffness: number, damping: number, mass: number, samples = 24): { css: string; ms: number } {
  let settle = 0;
  for (let ms = 0; ms <= 5000; ms++) if (Math.abs(pos(ms / 1000, stiffness, damping, mass) - 1) >= 0.002) settle = ms;
  const ms = Math.ceil((settle + 1) / 10) * 10;
  const pts = Array.from({ length: samples }, (_, i) => (i === samples - 1 ? 1 : pos((i / (samples - 1)) * (ms / 1000), stiffness, damping, mass)));
  pts[0] = 0;
  return { css: `linear(${pts.map(fmt).join(", ")})`, ms };
}
