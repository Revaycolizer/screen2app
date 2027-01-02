// A part's own colours: theme roles set as custom properties on a wrapper that draws no box of its own, so the part
// and everything inside it read them. Nothing else in the app sees them.
import type { CSSProperties, ReactNode } from "react";

export function Tint({ vars, children }: { vars: Record<string, string>; children: ReactNode }) {
  return <div style={{ display: "contents", ...vars } as CSSProperties}>{children}</div>;
}
