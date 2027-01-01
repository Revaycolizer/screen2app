import type { DragEvent } from "react";

export type Where = "before" | "after" | "inside";
export type Drag = { id: string | null; set: (id: string | null) => void };
type Over = { id: string; where: Where } | null;

/** where on a row a drop lands: the top quarter is before it, the bottom quarter after it, the middle inside it (containers) */
const zone = (e: DragEvent, box: boolean): Where => { const r = e.currentTarget.getBoundingClientRect(); const y = (e.clientY - r.top) / r.height; return y < 0.25 ? "before" : y > 0.75 || !box ? "after" : "inside"; };

/** HTML5 drag and drop for a row of the tree: the props to spread on it. */
export function treeDnd(target: string, box: boolean, movable: boolean, drag: Drag, setOver: (o: Over) => void, onMove: (id: string, target: string, where: Where) => void) {
  return {
    draggable: movable,
    onDragStart: (e: DragEvent) => { e.stopPropagation(); e.dataTransfer.setData("text/plain", target); drag.set(target); },
    onDragEnd: () => { drag.set(null); setOver(null); },
    onDragOver: (e: DragEvent) => { if (drag.id && drag.id !== target) { e.preventDefault(); e.stopPropagation(); setOver({ id: target, where: zone(e, box) }); } },
    onDrop: (e: DragEvent) => { e.preventDefault(); e.stopPropagation(); if (drag.id && drag.id !== target) onMove(drag.id, target, zone(e, box)); drag.set(null); setOver(null); },
  };
}
