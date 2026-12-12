// Modal behaviour for a dialog or sheet: focus moves in, Tab stays inside, Escape closes,
// and focus returns to whatever had it before. `ref` goes on the modal element (tabIndex -1).
import { useEffect, useRef } from "react";

const FOCUSABLE = 'button,a[href],input,select,textarea,[tabindex]:not([tabindex="-1"])';

export function useModal<T extends HTMLElement>(active: boolean, onClose: () => void) {
  const ref = useRef<T>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const el = ref.current;
    if (!active || !el) return;
    const before = document.activeElement as HTMLElement | null;
    const items = () => ([...el.querySelectorAll(FOCUSABLE)] as HTMLElement[]).filter((n) => !n.hasAttribute("disabled"));
    (items()[0] ?? el).focus();
    const onKey = (ev: Event) => {
      const e = ev as KeyboardEvent;
      if (e.key === "Escape") return close.current();
      if (e.key !== "Tab") return;
      const list = items();
      const [first, last] = [list[0] ?? el, list[list.length - 1] ?? el];
      const inside = el.contains(document.activeElement);
      if (!inside || (e.shiftKey && document.activeElement === first) || (!e.shiftKey && document.activeElement === last) || !list.length) {
        e.preventDefault();
        (e.shiftKey && inside ? last : first).focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      (before as { isConnected?: boolean } | null)?.isConnected && before?.focus();
    };
  }, [active]);
  return ref;
}
