import { useEffect, useRef, type CSSProperties, type MouseEvent } from "react";
import type { Style } from "./styleVars.ts";
import type { Layout, Model, Screen } from "../../../screen2app/src/core/model.ts";
import type { Size } from "../../../screen2app/src/core/flow-model.ts";
import { locate } from "../ops/find.ts";
import { isBox } from "../ops/flow.ts";
import { boxes } from "../ops/flow.ts";
import { largeFrame } from "../ops/layouts.ts";
import type { Design } from "../ops/types.ts";
import { drawScreen } from "./draw.tsx";
import { drawFlow } from "./drawFlow.tsx";
import { SIZE_LABEL, viewPlan, type Spot } from "./sizes.ts";
import { Selection } from "./Selection.tsx";
import { TOUCH } from "./touch"; // no extension: the Android build picks touch.android.ts
import { useDrag } from "./useDrag.ts";
import { usePan } from "./usePan.ts";
import { useWheelZoom } from "./useWheelZoom.ts";
import { INERT, NATIVE } from "./platform.ts";
import { hitPart } from "./hitPart.ts";
import { extent, TOP } from "./zoom.ts";

/** on a phone a finger pans the canvas only with the Hand tool: with Select, a drag is for moving the selected part (inline: the native host ignores this as a stylesheet rule) */
const LOCKED = { overflow: "hidden", touchAction: "none" } as unknown as Style;

type Props = {
  /** changes when a narrow window brings the canvas back into view, so the outline is measured again */ shown?: string;
  model: Model; design: Design; selected: string | null; screen: string | null; layout: "phone" | "large"; size: Size; zoom: number;
  onSelect: (id: string | null) => void; onMove: (gid: string, x: number, y: number) => void;
  onDuplicate: (id: string) => void; onRemove: (id: string) => void;
  hand: boolean; onScreen: (id: string, layout: "phone" | "large") => void; onZoom: (z: number) => void;
};

type Drawn = { s: Screen; l: Layout; f: Design["frames"][number]; large: boolean; spot: Spot };

/** every layout of every screen with where it is drawn: a screen's Phone (or container) layout, then its Large one */
const drawn = (model: Model, design: Design, size: Size): Drawn[] => {
  const plan = viewPlan(model, design, size);
  return model.screens.flatMap((s) => {
    const f = design.frames.find((x) => x.id === s.id);
    const lf = s.large ? largeFrame(design, s.id) : undefined;
    const big = s.large && lf ? [{ s, l: s.large, f: lf, large: true, spot: { x: lf.x, y: lf.y, w: s.large.w, h: s.large.h } }] : [];
    return [...(f ? [{ s, l: s as Layout, f, large: false, spot: plan.get(s.id)! }] : []), ...big];
  });
};

/** every screen at its stored position, drawn with the app's own components, scaled by the zoom */
export function Canvas({ shown, model, design, selected, screen, layout, size, zoom, onSelect, onMove, onDuplicate, onRemove, hand, onScreen, onZoom }: Props) {
  const press = useDrag(design, zoom, onSelect, onMove);
  const base = useRef<{ gid: string; x: number; y: number } | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const pan = usePan(scroller, hand);
  const zoomRef = useWheelZoom(zoom, onZoom);
  const spots = new Map(design.frames.map((f) => [f.id, f]));
  const { w: W, h: H } = extent(model, design, size);
  const kind = selected ? locate(design, selected)?.item.kind ?? null : null;
  const box = selected ? boxes(design).get(selected)?.node : undefined;

  useEffect(() => {
    const f = screen ? (layout === "large" ? largeFrame(design, screen) : null) ?? spots.get(screen) : null;
    if (f && scroller.current) scroller.current.scrollTo({ left: Math.max(0, (f.x - 40) * zoom), top: Math.max(0, (f.y - 40) * zoom), behavior: "smooth" });
  }, [screen, layout]); // eslint-disable-line react-hooks/exhaustive-deps

  const dragStart = () => {
    const f = selected ? locate(design, selected) : null;
    const flowed = selected && wrap.current?.querySelector(`[data-part=${JSON.stringify(selected)}]`)?.closest("[data-flowed]");
    base.current = f && !flowed ? { gid: f.group.id, x: f.group.x, y: f.group.y } : null;
  };
  const dragBy = (dx: number, dy: number) => { const b = base.current; if (b) onMove(b.gid, b.x + dx / zoom, b.y + dy / zoom); };
  const pick = (e: MouseEvent) => {
    const el = NATIVE ? hitPart(wrap.current, e.clientX, e.clientY) : (e.target as Element).closest("[data-part], [data-box]");
    e.preventDefault();
    e.stopPropagation();
    onSelect(el ? el.getAttribute("data-part") ?? el.getAttribute("data-box") : null);
    const f = (e.target as Element).closest("[data-frame]");
    if (f) onScreen(f.getAttribute("data-frame")!, f.getAttribute("data-layout") === "large" ? "large" : "phone");
  };

  return (
    <div className={hand ? "canvas hand" : "canvas"} style={TOUCH && !hand ? LOCKED : undefined} ref={(el) => { scroller.current = el; return zoomRef(el); }} onPointerDown={pan} onClick={hand ? undefined : () => onSelect(null)}>
      <div className="wrap" ref={wrap} style={{ width: W * zoom, height: H * zoom }}>
        <div className={zoom < 0.45 ? "stage far" : "stage"} style={{ width: W, height: H, transform: `scale(${zoom})`, "--z": zoom } as Style} onClickCapture={hand ? undefined : pick} onPointerDownCapture={hand ? undefined : press}>
          {drawn(model, design, size).map(({ s, l, f, large, spot }) => (
            <div key={f.id} data-frame={s.id} data-layout={large ? "large" : "phone"} data-flowed={s.flow ? "" : undefined} className={"frame" + (s.id === screen && large === (layout === "large") ? " current" : "")} style={{ left: spot.x + 40, top: spot.y + TOP, width: spot.w, height: spot.h }}>
              <div className="frame-name"><b>{s.name}</b><i>{large ? `Large · ${l.w} × ${l.h}` : s.flow ? `${SIZE_LABEL[size]} · ${spot.w} px` : s.large ? `Phone · ${s.route}` : s.route}</i></div>
              <div className={s.flow && size !== "phone" ? "shot flow wide" : s.flow ? "shot flow" : "shot"} style={INERT}>{s.flow ? drawFlow(s, size, spot) : drawScreen(s, l)}</div>
            </div>
          ))}
        </div>
        <Selection wrap={wrap} id={selected} kind={kind} label={box && isBox(box) ? String(box.box) : undefined} tick={JSON.stringify(design) + zoom + size + (shown ?? "")} zoom={zoom} onDragStart={dragStart} onDragBy={dragBy} onDuplicate={onDuplicate} onRemove={onRemove} />
      </div>
    </div>
  );
}
