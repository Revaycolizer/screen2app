// menu: a short list of actions on a raised panel; each entry can go to a screen (or open another part).
import { Icon } from "./Icon.tsx";
import { c, r, resetButton, shadow, tag, type PartProps } from "./kit.ts";

export type MenuItem = { label: string; icon: string | null };
export type MenuProps = PartProps & { items: MenuItem[]; width?: number; onTab?: (i: number) => void };

export const raised = { background: c("surfaceContainer"), color: c("onSurface"), boxShadow: shadow.high, boxSizing: "border-box" } as const;
export const row = { ...resetButton, justifyContent: "flex-start", gap: 12, width: "100%", height: 48, padding: "0 16px", border: "none", background: "transparent", color: c("onSurface"), fontSize: 16 } as const;

export function MenuRows({ items, onTab }: Pick<MenuProps, "items" | "onTab">) {
  return <>{items.map((t, i) => (
    <button key={i} type="button" role="menuitem" onClick={() => onTab?.(i)} style={row}>
      <Icon name={t.icon} size={24} color={c("onSurfaceVariant")} />{t.label}
    </button>
  ))}</>;
}

export function Menu({ part, items, width = 220, onTab }: MenuProps) {
  return <div {...tag(part)} role="menu" style={{ ...raised, width, maxWidth: "100%", padding: "8px 0", borderRadius: r(12) }}><MenuRows items={items} onTab={onTab} /></div>;
}
