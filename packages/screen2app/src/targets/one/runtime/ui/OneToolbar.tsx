// toolbar, drawn by One's own Toolbar (`one/ui`: arrow-key focus between the buttons), skinned like the kit's floating pill.
import * as UI from "one/ui";
import { Icon } from "./Icon.tsx";
import { c, iconName, r, resetButton, tag } from "./kit.ts";
import type { ToolbarProps } from "./Toolbar.tsx";

const ink = (pct: number) => `color-mix(in srgb, var(--md-shadow) ${pct}%, transparent)`;
const slot = { width: 48, height: 48, borderRadius: r(24), flex: "0 0 auto" } as const;

export function OneToolbar({ part, tabs, variant = "filled", onTab }: ToolbarProps) {
  const vibrant = variant === "filled";
  const color = vibrant ? c("onPrimaryContainer") : c("onSurfaceVariant");
  return (
    <UI.Toolbar.Root {...tag(part)} style={{ display: "flex", alignItems: "center", gap: 4, padding: "0 8px", height: 64, boxSizing: "border-box", borderRadius: r(32), background: vibrant ? c("primaryContainer") : c("surfaceContainer"), color, boxShadow: `0 2px 6px ${ink(14)}, 0 1px 2px ${ink(10)}` }}>
      {tabs.map((t, i) =>
        onTab ? (
          <UI.Toolbar.Button key={i} aria-label={iconName(t.icon) || t.label || "action"} onClick={() => onTab(i)} style={{ ...resetButton, ...slot, border: "none", padding: 0, background: "transparent", color }}>
            <Icon name={t.icon} />
          </UI.Toolbar.Button>
        ) : (
          <span key={i} role="img" aria-label={iconName(t.icon) || t.label || "action"} style={{ ...slot, display: "grid", placeItems: "center" }}>
            <Icon name={t.icon} />
          </span>
        ),
      )}
    </UI.Toolbar.Root>
  );
}
