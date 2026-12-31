// navRail: the navigation bar of a large layout, a column down the left edge with a pill on the selected destination.
import { Icon } from "./Icon.tsx";
import { c, ellipsis, r, resetButton, tag, type PartProps } from "./kit.ts";
import type { NavTab } from "./BottomNav.tsx";

export type NavRailProps = PartProps & { tabs: NavTab[]; selected: number; height: number; onTab?: (index: number) => void };

export function NavRail({ part, tabs, selected, height, onTab }: NavRailProps) {
  return (
    <nav {...tag(part)} style={{ width: "100%", height: "100%", minHeight: height, padding: "44px 0 0", boxSizing: "border-box", display: "flex", flexDirection: "column", alignItems: "center", gap: 12, background: c("surfaceContainer") }}>
      {tabs.map((t, i) => {
        const on = i === selected;
        return (
          <button
            key={i}
            type="button"
            aria-current={on ? "page" : undefined}
            aria-label={t.label || t.icon || undefined}
            onClick={() => onTab?.(i)}
            style={{ ...resetButton, flexDirection: "column", gap: 4, width: "100%", border: "none", background: "transparent", padding: 0 }}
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
