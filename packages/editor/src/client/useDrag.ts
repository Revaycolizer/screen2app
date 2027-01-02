import { useEffect, useRef, type PointerEvent } from "react";
import { locate } from "../ops/find.ts";
import type { Design } from "../ops/types.ts";

type Drag = { gid: string; px: number; py: number; gx: number; gy: number; moved: boolean };
const SLOP = 4;

/** press on a part to select it; drag to move its group (a node's position is its group's), in design units whatever the zoom */
export function useDrag(design: Design, zoom: number, onSelect: (id: string) => void, onMove: (gid: string, x: number, y: number) => void) {
  const drag = useRef<Drag | null>(null);
  const live = useRef({ zoom, onMove });
  live.current = { zoom, onMove };
  const move = useRef((e: globalThis.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = (e.clientX - d.px) / live.current.zoom;
    const dy = (e.clientY - d.py) / live.current.zoom;
    if (!d.moved && Math.hypot(dx, dy) * live.current.zoom < SLOP) return;
    d.moved = true;
    live.current.onMove(d.gid, d.gx + dx, d.gy + dy);
  });
  const up = useRef(() => {
    drag.current = null;
    window.removeEventListener("pointermove", move.current as EventListener);
  });
  useEffect(() => up.current, []);
  return (e: PointerEvent) => {
    if ((e.target as Element).closest("[data-flowed]")) return; // parts of containers are placed by the flow, not dragged
    const id = (e.target as Element).closest("[data-part]")?.getAttribute("data-part");
    const f = id ? locate(design, id) : null;
    if (!id || !f || e.button !== 0) return;
    onSelect(id);
    drag.current = { gid: f.group.id, px: e.clientX, py: e.clientY, gx: f.group.x, gy: f.group.y, moved: false };
    window.addEventListener("pointermove", move.current as EventListener);
    window.addEventListener("pointerup", up.current, { once: true });
  };
}
