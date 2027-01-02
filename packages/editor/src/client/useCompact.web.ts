import { useEffect, useState } from "react";

const QUERY = "(max-width: 760px)";

/** A narrow window (a phone, or a browser made narrow) shows one pane at a time instead of three. */
export function useCompact(): boolean {
  const [on, set] = useState(() => typeof window !== "undefined" && window.matchMedia(QUERY).matches);
  useEffect(() => {
    const m = window.matchMedia(QUERY);
    const f = () => set(m.matches);
    f();
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  return on;
}
