import { useEffect, useRef, type PointerEvent, type RefObject } from "react";

type From = { x: number; y: number; l: number; t: number };

/** drag the canvas by hand: with the hand tool, with Space held, or with the middle button */
export function usePan(ref: RefObject<HTMLDivElement | null>, hand: boolean) {
  const from = useRef<From | null>(null);
  const move = useRef((e: globalThis.PointerEvent) => {
    const f = from.current;
    const el = ref.current;
    if (!f || !el) return;
    el.scrollLeft = f.l - (e.clientX - f.x);
    el.scrollTop = f.t - (e.clientY - f.y);
  });
  const up = useRef(() => {
    from.current = null;
    ref.current?.classList.remove("grabbing");
    window.removeEventListener("pointermove", move.current);
  });
  useEffect(() => up.current, []);
  return (e: PointerEvent) => {
    const el = ref.current;
    if (!el || !((hand && e.button === 0) || e.button === 1)) return;
    e.preventDefault();
    from.current = { x: e.clientX, y: e.clientY, l: el.scrollLeft, t: el.scrollTop };
    el.classList.add("grabbing");
    window.addEventListener("pointermove", move.current);
    window.addEventListener("pointerup", up.current, { once: true });
  };
}

/** Ctrl (or Cmd) + wheel zooms the canvas; a plain wheel scrolls it */
export function useWheelZoom(ref: RefObject<HTMLDivElement | null>, zoom: number, onZoom: (z: number) => void) {
  const live = useRef({ zoom, onZoom });
  live.current = { zoom, onZoom };
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const on = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      live.current.onZoom(live.current.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1));
    };
    el.addEventListener("wheel", on, { passive: false });
    return () => el.removeEventListener("wheel", on);
  }, [ref]);
}
