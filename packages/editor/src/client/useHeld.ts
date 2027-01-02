import { useEffect, useState } from "react";

const typing = (e: KeyboardEvent) => /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement)?.tagName ?? "");

/** true while the key is held, unless a text field has focus */
export function useHeld(code: string): boolean {
  const [on, set] = useState(false);
  useEffect(() => {
    const down = (e: KeyboardEvent) => { if (e.code === code && !typing(e)) { e.preventDefault(); set(true); } };
    const up = (e: KeyboardEvent) => { if (e.code === code) { e.preventDefault(); set(false); } };
    const off = () => set(false);
    window.addEventListener("keydown", down as EventListener);
    window.addEventListener("keyup", up as EventListener);
    window.addEventListener("blur", off);
    return () => { window.removeEventListener("keydown", down as EventListener); window.removeEventListener("keyup", up as EventListener); window.removeEventListener("blur", off); };
  }, [code]);
  return on;
}
