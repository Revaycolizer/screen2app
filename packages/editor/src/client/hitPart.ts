/** the smallest element matching `selector` under a point, by its measured box (the drawn parts do not receive touches in a window) */
export function hitPart(root: Element | null, x: number, y: number, selector = "[data-part], [data-box]"): Element | null {
  if (!root || !Number.isFinite(x) || !Number.isFinite(y)) return null;
  let best: Element | null = null;
  let area = Infinity;
  root.querySelectorAll(selector).forEach((el) => {
    const r = el.getBoundingClientRect();
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) return;
    const a = r.width * r.height;
    if (a <= area) { area = a; best = el; }
  });
  return best;
}
