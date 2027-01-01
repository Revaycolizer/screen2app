// tabs, drawn by One's own Tabs (`one/ui`), skinned like the kit's primary tab row.
import * as UI from "one/ui";
import { useState } from "react";
import { Icon } from "./Icon.tsx";
import { c, resetButton, tag } from "./kit.ts";
import type { TabsProps } from "./Tabs.tsx";

export function OneTabs({ part, tabs, selected }: TabsProps) {
  const [on, setOn] = useState(selected);
  return (
    <UI.Tabs.Root value={String(on)} onValueChange={(v: string) => setOn(Number(v))} style={{ width: "100%" }}>
      <UI.Tabs.List {...tag(part)} style={{ display: "flex", height: 48, width: "100%", background: c("surface"), borderBottom: `1px solid ${c("outlineVariant")}`, boxSizing: "border-box", overflowX: "auto" }}>
        {tabs.map((t, i) => (
          <UI.Tabs.Tab key={i} value={String(i)} style={{ ...resetButton, flex: 1, minWidth: 72, height: 47, gap: 6, border: "none", background: "transparent", position: "relative", fontSize: 14, fontWeight: 500, color: i === on ? c("primary") : c("onSurfaceVariant") }}>
            <Icon name={t.icon} size={20} />
            {t.label}
            {i === on && <span aria-hidden="true" style={{ position: "absolute", left: 12, right: 12, bottom: 0, height: 3, borderRadius: "3px 3px 0 0", background: c("primary") }} />}
          </UI.Tabs.Tab>
        ))}
      </UI.Tabs.List>
    </UI.Tabs.Root>
  );
}
