import { useLayoutEffect, useState, type RefObject } from "react";

type Rect = { x: number; y: number; w: number; h: number };

/** the outline of the selected part, measured from the real element so it can never drift from what is drawn */
export function Selection({ wrap, id, tick, zoom }: { wrap: RefObject<HTMLDivElement | null>; id: string | null; tick: string; zoom: number }) {
  const [r, setR] = useState<Rect | null>(null);
  useLayoutEffect(() => {
    const root = wrap.current;
    const el = id && root ? root.querySelector(`[data-part="${CSS.escape(id)}"]`) : null;
    if (!el || !root) return setR(null);
    const a = el.getBoundingClientRect();
    const b = root.getBoundingClientRect();
    setR({ x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height });
  }, [id, tick, wrap]);
  if (!r) return null;
  return (
    <div className="sel" style={{ left: r.x, top: r.y, width: r.w, height: r.h }}>
      {["tl", "tr", "bl", "br"].map((c) => <i key={c} className={"handle " + c} />)}
      <span className="sel-size">{Math.round(r.w / zoom)} x {Math.round(r.h / zoom)}</span>
    </div>
  );
}
