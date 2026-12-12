// snackbar: inverse surface message; its action (Dismiss, Retry) closes it.
import { useState } from "react";
import { c, r, resetButton, shadow, tag, type PartProps } from "./kit.ts";

export type SnackbarProps = PartProps & { label: string; action?: string | null };

export function Snackbar({ part, label, action }: SnackbarProps) {
  const [shown, setShown] = useState(true);
  if (!shown) return null;
  return (
    <div {...tag(part)} role="status" style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 48, width: "100%", boxSizing: "border-box", padding: "0 8px 0 16px", borderRadius: r(4), background: c("inverseSurface"), color: c("inverseOnSurface"), boxShadow: shadow.fab, fontSize: 14 }}>
      <span style={{ flex: 1 }}>{label}</span>
      {action && <button type="button" onClick={() => setShown(false)} style={{ ...resetButton, border: "none", background: "transparent", color: c("inversePrimary"), height: 36, padding: "0 8px", fontSize: 14, fontWeight: 500 }}>{action}</button>}
    </div>
  );
}
