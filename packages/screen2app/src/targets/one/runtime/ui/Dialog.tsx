// dialog: drawn open where the design placed it (as Canvas shows it); its actions close it.
import { useState } from "react";
import { useModal } from "./useModal.ts";
import { Icon } from "./Icon.tsx";
import { c, r, resetButton, shadow, tag, type PartProps, type Press } from "./kit.ts";

export type DialogProps = PartProps & {
  label: string;
  supporting?: string | null;
  icon?: string | null;
  width?: number;
  height?: number;
  /** action labels, e.g. ["Cancel", "OK"]; the last one is the confirm action */
  actions: string[];
  onConfirm?: Press;
};

export function Dialog({ part, label, supporting, icon, width = 312, height = 220, actions, onConfirm }: DialogProps) {
  const [open, setOpen] = useState(true);
  const ref = useModal<HTMLElement>(open, () => setOpen(false));
  if (!open) return null;
  return (
    <section
      {...tag(part)}
      ref={ref}
      role="dialog"
      aria-modal="true"
      tabIndex={-1}
      aria-label={label}
      style={{ width, minHeight: height, maxWidth: "100%", boxSizing: "border-box", padding: 24, display: "flex", flexDirection: "column", alignItems: "center", gap: 16, borderRadius: r(28), background: c("surfaceContainerHigh"), color: c("onSurface"), boxShadow: shadow.high }}
    >
      <Icon name={icon} color={c("secondary")} />
      <h2 style={{ margin: 0, fontSize: 24, fontWeight: 400, textAlign: "center" }}>{label}</h2>
      {supporting && <p style={{ margin: 0, fontSize: 14, color: c("onSurfaceVariant"), alignSelf: "stretch" }}>{supporting}</p>}
      <div style={{ display: "flex", gap: 8, alignSelf: "flex-end", marginTop: "auto" }}>
        {actions.map((a, i) => (
          <button
            key={a}
            type="button"
            onClick={() => { setOpen(false); if (i === actions.length - 1) onConfirm?.(); }}
            style={{ ...resetButton, height: 40, padding: "0 12px", border: "none", borderRadius: 20, background: "transparent", color: c("primary"), fontSize: 14, fontWeight: 500 }}
          >
            {a}
          </button>
        ))}
      </div>
    </section>
  );
}
