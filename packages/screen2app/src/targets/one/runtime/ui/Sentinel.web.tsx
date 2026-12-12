// Web: calls onVisible when the end of the list scrolls into view (infinite scroll).
import { useEffect, useRef } from "react";

export function Sentinel({ onVisible }: { onVisible: () => void }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const latest = useRef(onVisible);
  latest.current = onVisible;
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) latest.current();
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} data-sentinel="" aria-hidden="true" style={{ height: 1 }} />;
}
