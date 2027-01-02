import { useEffect, useRef } from "react";

/** Ctrl (or Cmd) + wheel zooms the canvas; a plain wheel scrolls it */
export function useWheelZoom(zoom: number, onZoom: (z: number) => void) {
  const ref = useRef<HTMLElement | null>(null);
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
  }, []);
  return (el: unknown) => { ref.current = el as HTMLElement | null; return undefined; };
}
