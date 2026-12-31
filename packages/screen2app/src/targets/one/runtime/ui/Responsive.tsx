// Shows the Phone or the Large layout of a screen by window width: 768 px and up is Large.
// The pre-rendered page and the first client render hold both, and a media query shows the right one, so
// nothing flashes; once the page is live only the layout in use stays mounted (no duplicate ids, no second
// list load). A window that is resized across the breakpoint switches layout.
import { useSyncExternalStore, type ReactNode } from "react";

const QUERY = "(min-width: 768px)";
type Mode = "both" | "phone" | "large";

const CSS = ".s2a-p,.s2a-l{display:contents}.s2a-l{display:none}@media (min-width:768px){.s2a-p{display:none}.s2a-l{display:contents}}";

const subscribe = (on: () => void) => {
  if (typeof matchMedia !== "function") return () => {};
  const q = matchMedia(QUERY);
  q.addEventListener("change", on);
  return () => q.removeEventListener("change", on);
};
const now = (): Mode => (typeof matchMedia === "function" && matchMedia(QUERY).matches ? "large" : "phone");
const server = (): Mode => "both";

export function Responsive({ phone, large }: { phone: ReactNode; large: ReactNode }) {
  const mode = useSyncExternalStore(subscribe, now, server);
  return (
    <>
      <style>{CSS}</style>
      {mode !== "large" && <div className="s2a-p">{phone}</div>}
      {mode !== "phone" && <div className="s2a-l">{large}</div>}
    </>
  );
}
