// Android: the row does not scroll (it did not draw), and the glyph gets the tab colour; web keeps scrolling.
// tabs: a primary tab row; the selection is local state seeded from the design.
import { useState } from "react";
import { Icon } from "./Icon.tsx";
import { c, resetButton, tag, type PartProps } from "./kit.ts";
import type { NavTab } from "./BottomNav.tsx";

export type TabsProps = PartProps & { tabs: NavTab[]; selected: number };

export function Tabs({ part, tabs, selected }: TabsProps) {
  const [on, setOn] = useState(selected);
  return (
    <div {...tag(part)} role="tablist" style={{ display: "flex", height: 48, width: "100%", background: c("surface"), borderBottom: `1px solid ${c("outlineVariant")}`, boxSizing: "border-box", overflowX: process.env.ONE_PLATFORM === "web" ? "auto" : undefined }}>
      {tabs.map((t, i) => (
        <button
          key={i}
          type="button"
          role="tab"
          aria-selected={i === on}
          onClick={() => setOn(i)}
          style={{ ...resetButton, flex: 1, minWidth: 72, height: 47, gap: 6, border: "none", background: "transparent", position: "relative", fontSize: 14, fontWeight: 500, color: i === on ? c("primary") : c("onSurfaceVariant") }}
        >
          <Icon name={t.icon} size={20} color={i === on ? c("primary") : c("onSurfaceVariant")} />
          {t.label}
          {i === on && <span aria-hidden="true" style={{ position: "absolute", left: 12, right: 12, bottom: 0, height: 3, borderRadius: "3px 3px 0 0", background: c("primary") }} />}
        </button>
      ))}
    </div>
  );
}
