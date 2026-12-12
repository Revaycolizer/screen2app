// bottomNav: navigation bar with a pill indicator on the selected destination.
import { Icon } from "./Icon.tsx";
import { c, ellipsis, r, resetButton, tag, type PartProps } from "./kit.ts";

export type NavTab = { label: string; icon: string | null };
export type BottomNavProps = PartProps & { tabs: NavTab[]; selected: number; onTab?: (index: number) => void };

export function BottomNav({ part, tabs, selected, onTab }: BottomNavProps) {
  return (
    <nav {...tag(part)} style={{ height: 104, padding: "0 4px 24px", boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "space-around", background: c("surfaceContainer"), width: "100%" }}>
      {tabs.map((t, i) => {
        const on = i === selected;
        return (
          <button
            key={i}
            type="button"
            aria-current={on ? "page" : undefined}
            aria-label={t.label || t.icon || undefined}
            onClick={() => onTab?.(i)}
            style={{ ...resetButton, flexDirection: "column", gap: 4, flex: 1, minWidth: 0, border: "none", background: "transparent", padding: 0 }}
          >
            <span style={{ width: 56, height: 32, borderRadius: r(16), display: "grid", placeItems: "center", background: on ? c("secondaryContainer") : "transparent", color: on ? c("onSecondaryContainer") : c("onSurfaceVariant") }}>
              <Icon name={t.icon} size={22} fill={on} />
            </span>
            {t.label && <span style={{ fontSize: 11, fontWeight: on ? 600 : 400, color: on ? c("onSurface") : c("onSurfaceVariant"), maxWidth: "100%", ...ellipsis }}>{t.label}</span>}
          </button>
        );
      })}
    </nav>
  );
}
