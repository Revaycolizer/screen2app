import { useEffect, useRef, type CSSProperties, type MouseEvent } from "react";
import type { Layout, Model, Screen } from "../../../screen2app/src/core/model.ts";
import { locate } from "../ops/find.ts";
import { largeFrame } from "../ops/layouts.ts";
import type { Design } from "../ops/types.ts";
import { drawScreen } from "./draw.tsx";
import { Selection } from "./Selection.tsx";
import { useDrag } from "./useDrag.ts";
import { usePan, useWheelZoom } from "./usePan.ts";
import { extent, TOP } from "./zoom.ts";

type Props = {
  model: Model; design: Design; selected: string | null; screen: string | null; layout: "phone" | "large"; zoom: number;
  onSelect: (id: string | null) => void; onMove: (gid: string, x: number, y: number) => void;
  onDuplicate: (id: string) => void; onRemove: (id: string) => void;
  hand: boolean; onScreen: (id: string, layout: "phone" | "large") => void; onZoom: (z: number) => void;
};

type Drawn = { s: Screen; l: Layout; f: Design["frames"][number]; large: boolean };

/** every layout of every screen with the frame that holds its position: a screen's Phone layout, then its Large one */
const drawn = (model: Model, design: Design): Drawn[] =>
  model.screens.flatMap((s) => {
    const f = design.frames.find((x) => x.id === s.id);
    const lf = s.large ? largeFrame(design, s.id) : undefined;
    return [...(f ? [{ s, l: s as Layout, f, large: false }] : []), ...(s.large && lf ? [{ s, l: s.large, f: lf, large: true }] : [])];
  });

/** every screen at its stored position, drawn with the app's own components, scaled by the zoom */
export function Canvas({ model, design, selected, screen, layout, zoom, onSelect, onMove, onDuplicate, onRemove, hand, onScreen, onZoom }: Props) {
  const press = useDrag(design, zoom, onSelect, onMove);
  const wrap = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const pan = usePan(scroller, hand);
  useWheelZoom(scroller, zoom, onZoom);
  const spots = new Map(design.frames.map((f) => [f.id, f]));
  const { w: W, h: H } = extent(model, design);
  const kind = selected ? locate(design, selected)?.item.kind ?? null : null;

  useEffect(() => {
    const f = screen ? (layout === "large" ? largeFrame(design, screen) : null) ?? spots.get(screen) : null;
    if (f && scroller.current) scroller.current.scrollTo({ left: Math.max(0, (f.x - 40) * zoom), top: Math.max(0, (f.y - 40) * zoom), behavior: "smooth" });
  }, [screen, layout]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (e: MouseEvent) => {
    const el = (e.target as Element).closest("[data-part]");
    e.preventDefault();
    e.stopPropagation();
    onSelect(el ? el.getAttribute("data-part") : null);
    const f = (e.target as Element).closest("[data-frame]");
    if (f) onScreen(f.getAttribute("data-frame")!, f.getAttribute("data-layout") === "large" ? "large" : "phone");
  };

  return (
    <div className={hand ? "canvas hand" : "canvas"} ref={scroller} onPointerDown={pan} onClick={hand ? undefined : () => onSelect(null)}>
      <div className="wrap" ref={wrap} style={{ width: W * zoom, height: H * zoom }}>
        <div className={zoom < 0.45 ? "stage far" : "stage"} style={{ width: W, height: H, transform: `scale(${zoom})`, "--z": zoom } as CSSProperties} onClickCapture={hand ? undefined : pick} onPointerDownCapture={hand ? undefined : press}>
          {drawn(model, design).map(({ s, l, f, large }) => (
            <div key={f.id} data-frame={s.id} data-layout={large ? "large" : "phone"} className={"frame" + (s.id === screen && large === (layout === "large") ? " current" : "")} style={{ left: f.x + 40, top: f.y + TOP, width: l.w, height: l.h }}>
              <div className="frame-name"><b>{s.name}</b><i>{large ? `Large · ${l.w} × ${l.h}` : s.large ? `Phone · ${s.route}` : s.route}</i></div>
              <div className="shot">{drawScreen(s, l)}</div>
            </div>
          ))}
        </div>
        <Selection wrap={wrap} id={selected} kind={kind} tick={JSON.stringify(design) + zoom} zoom={zoom} onDuplicate={onDuplicate} onRemove={onRemove} />
      </div>
    </div>
  );
}
