import { useEffect, useRef, useState, type KeyboardEvent } from "react";

/** arrow keys, Enter and Esc for a list in a popup; `reset` returns the highlight to the top when it changes */
export function useNav(count: number, pick: (i: number) => void, close: () => void, reset: unknown) {
  const [at, setAt] = useState(0);
  const active = useRef<HTMLButtonElement>(null);
  useEffect(() => { setAt(0); }, [reset]);
  useEffect(() => { active.current?.scrollIntoView({ block: "nearest" }); }, [at]);
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") return e.preventDefault(), close();
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      return setAt((at + (e.key === "ArrowDown" ? 1 : count - 1)) % Math.max(count, 1));
    }
    if (e.key === "Enter" && count > 0) return e.preventDefault(), pick(at);
  };
  return { at, setAt, active, onKeyDown };
}
