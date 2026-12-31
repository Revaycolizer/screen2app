import { useEffect, useRef, type CSSProperties, type MouseEvent } from "react";
import type { Model } from "../../../screen2app/src/core/model.ts";
import { locate } from "../ops/find.ts";
import type { Design } from "../ops/types.ts";
import { drawScreen } from "./draw.tsx";
import { Selection } from "./Selection.tsx";
import { useDrag } from "./useDrag.ts";
import { extent, TOP } from "./zoom.ts";

type Props = {
  model: Model; design: Design; selected: string | null; screen: string | null; zoom: number;
  onSelect: (id: string | null) => void; onMove: (gid: string, x: number, y: number) => void;
  onDuplicate: (id: string) => void; onRemove: (id: string) => void;
};

/** every screen at its stored position, drawn with the app's own components, scaled by the zoom */
export function Canvas({ model, design, selected, screen, zoom, onSelect, onMove, onDuplicate, onRemove }: Props) {
  const press = useDrag(design, zoom, onSelect, onMove);
  const wrap = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const spots = new Map(design.frames.map((f) => [f.id, f]));
  const { w: W, h: H } = extent(model, design);
  const kind = selected ? locate(design, selected)?.item.kind ?? null : null;

  useEffect(() => {
    const f = screen ? spots.get(screen) : null;
    if (f && scroller.current) scroller.current.scrollTo({ left: Math.max(0, (f.x - 40) * zoom), top: 0, behavior: "smooth" });
  }, [screen]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (e: MouseEvent) => {
    const el = (e.target as Element).closest("[data-part]");
    e.preventDefault();
    e.stopPropagation();
    onSelect(el ? el.getAttribute("data-part") : null);
  };

  return (
    <div className="canvas" ref={scroller} onClick={() => onSelect(null)}>
      <div className="wrap" ref={wrap} style={{ width: W * zoom, height: H * zoom }}>
        <div className="stage" style={{ width: W, height: H, transform: `scale(${zoom})`, "--z": zoom } as CSSProperties} onClickCapture={pick} onPointerDownCapture={press}>
          {model.screens.map((s) => (
            <div key={s.id} className={"frame" + (s.id === screen ? " current" : "")} style={{ left: (spots.get(s.id)?.x ?? 0) + 40, top: (spots.get(s.id)?.y ?? 0) + TOP, width: s.w, height: s.h }}>
              <div className="frame-name"><b>{s.name}</b><i>{s.route}</i></div>
              <div className="shot">{drawScreen(s)}</div>
            </div>
          ))}
        </div>
        <Selection wrap={wrap} id={selected} kind={kind} tick={JSON.stringify(design) + zoom} zoom={zoom} onDuplicate={onDuplicate} onRemove={onRemove} />
      </div>
    </div>
  );
}
