import { useRef } from "react";
import { Gestures, useGesture } from "one/gestures";

/** in a window the selected part is moved by dragging its outline: the outline takes the touch, the part under it does not */
export function useSelDrag(start: () => void, by: (dx: number, dy: number) => void) {
  const live = useRef({ start, by });
  live.current = { start, by };
  const ref = useGesture(Gestures.pan({ onBegin: () => live.current.start(), onChange: (e) => live.current.by(e.translation.x, e.translation.y) }));
  return { ref, style: { pointerEvents: "auto" } as const };
}
