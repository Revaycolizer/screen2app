import { useLayoutEffect, useState, type RefObject } from "react";
import { Icon } from "./Icon.tsx";
import { words } from "./kinds.ts";
import { useSelDrag } from "./useSelDrag.ts";

type Rect = { x: number; y: number; w: number; h: number };
type Props = { wrap: RefObject<HTMLDivElement | null>; id: string | null; kind: string | null; /** the name of a container (it has no kind, and no duplicate or delete here) */ label?: string; tick: string; zoom: number; onDragStart: () => void; onDragBy: (dx: number, dy: number) => void; onDuplicate: (id: string) => void; onRemove: (id: string) => void };

/** the outline of the selected part, measured from the real element so it can never drift from what is drawn */
export function Selection({ wrap, id, kind, label, tick, zoom, onDragStart, onDragBy, onDuplicate, onRemove }: Props) {
  const drag = useSelDrag(onDragStart, onDragBy);
  const [r, setR] = useState<Rect | null>(null);
  useLayoutEffect(() => {
    const root = wrap.current;
    const el = id && root ? root.querySelector(`[data-part=${JSON.stringify(id)}], [data-box=${JSON.stringify(id)}], [data-group=${JSON.stringify(id)}]`) : null;
    if (!el || !root) return setR(null);
    const a = el.getBoundingClientRect();
    const b = root.getBoundingClientRect();
    setR({ x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height });
  }, [id, tick, wrap]);
  if (!r || !id) return null;
  return (
    <div className="sel" ref={drag.ref} style={{ left: r.x, top: r.y, width: r.w, height: r.h, ...drag.style }}>
      {["tl", "tr", "bl", "br"].map((c) => <i key={c} className={"handle " + c} />)}
      <span className="sel-size">{Math.round(r.w / zoom)} × {Math.round(r.h / zoom)}</span>
      <div className={r.y < 56 ? "mini below" : "mini"} onClick={(e) => e.stopPropagation()}>
        <span className="kind"><Icon kind={kind ?? undefined} />{label ? label.replace(/^./, (c) => c.toUpperCase()) : kind ? words(kind).replace(/^./, (c) => c.toUpperCase()) : ""}</span>
        {!label && <button className="ib" onClick={() => onDuplicate(id)} title="Duplicate" aria-label="Duplicate"><Icon name="copy" /></button>}
        <button className="ib" onClick={() => onRemove(id)} title="Delete" aria-label="Delete"><Icon name="trash" /></button>
      </div>
    </div>
  );
}
