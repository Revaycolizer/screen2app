// toolbar: a floating pill of icon buttons that hugs its icons (48dp each, 4dp apart, 8dp at the ends).
// `filled` is the vibrant primaryContainer bar, any other variant the neutral surfaceContainer one.
import { Icon } from "./Icon.tsx";
import { c, iconName, r, resetButton, tag, type PartProps } from "./kit.ts";

export type ToolbarProps = PartProps & { tabs: { label: string; icon: string | null }[]; variant?: string; onTab?: (i: number) => void };

const ink = (pct: number) => `color-mix(in srgb, var(--md-shadow) ${pct}%, transparent)`;
const slot = { width: 48, height: 48, borderRadius: r(24), flex: "0 0 auto" } as const;

export function Toolbar({ part, tabs, variant = "filled", onTab }: ToolbarProps) {
  const vibrant = variant === "filled";
  const color = vibrant ? c("onPrimaryContainer") : c("onSurfaceVariant");
  return (
    <div
      {...tag(part)}
      role="toolbar"
      style={{ display: "flex", alignItems: "center", gap: 4, padding: "0 8px", height: 64, boxSizing: "border-box", borderRadius: r(32), background: vibrant ? c("primaryContainer") : c("surfaceContainer"), color, boxShadow: `0 2px 6px ${ink(14)}, 0 1px 2px ${ink(10)}` }}
    >
      {tabs.map((t, i) =>
        onTab ? (
          <button key={i} type="button" aria-label={iconName(t.icon) || t.label || "action"} onClick={() => onTab(i)} style={{ ...resetButton, ...slot, border: "none", padding: 0, background: "transparent", color }}>
            <Icon name={t.icon} />
          </button>
        ) : (
          <span key={i} role="img" aria-label={iconName(t.icon) || t.label || "action"} style={{ ...slot, display: "grid", placeItems: "center" }}>
            <Icon name={t.icon} />
          </span>
        ),
      )}
    </div>
  );
}
