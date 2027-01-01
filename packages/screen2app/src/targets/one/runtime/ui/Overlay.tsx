// A part that a press opens: nothing until then, then the part where the design put it, over a scrim; a tap outside
// the part, or a button inside it, closes it again.
import { useEffect, type ReactNode } from "react";
import { closePart, useOpen } from "./overlay.ts";

const WHOLE = { position: "absolute", left: -4000, top: -4000, width: 8000, height: 8000 } as const; // covers the screen under any transform

export function Overlay({ part, children }: { part: string; children: ReactNode }) {
  const open = useOpen(part);
  useEffect(() => () => closePart(part), [part]);
  if (!open) return null;
  return (
    <div data-overlay={part} style={{ position: "relative", zIndex: 50 }}>
      <div aria-hidden="true" onClick={() => closePart(part)} style={{ ...WHOLE, background: "color-mix(in srgb, var(--md-shadow) 32%, transparent)" }} />
      <div style={{ position: "relative" }} onClick={(e) => { if ((e.target as HTMLElement).closest("button")) closePart(part); }}>{children}</div>
    </div>
  );
}
