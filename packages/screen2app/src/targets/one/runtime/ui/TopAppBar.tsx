// topAppBar: 24dp status area + 64dp row with a leading icon, title and trailing icon.
import { Icon } from "./Icon.tsx";
import { c, ellipsis, iconName, resetButton, tag, type PartProps, type Press } from "./kit.ts";

export type TopAppBarProps = PartProps & {
  label: string;
  icon?: string | null;
  icon2?: string | null;
  onIcon?: Press;
  onIcon2?: Press;
  /** bar height: 88 on a phone (status area + row); less drops the status area, as on a large layout */
  height?: number;
};

const slot = (icon: string | null | undefined, onPress: Press, color: string) => (
  <button
    type="button"
    aria-label={iconName(icon) || undefined}
    onClick={onPress}
    tabIndex={icon ? 0 : -1}
    style={{ ...resetButton, width: 48, height: 48, border: "none", background: "transparent", borderRadius: 24, color, visibility: icon ? "visible" : "hidden" }}
  >
    <Icon name={icon} />
  </button>
);

export function TopAppBar({ part, label, icon, icon2, onIcon, onIcon2, height = 88 }: TopAppBarProps) {
  return (
    <header {...tag(part)} style={{ height, paddingTop: Math.max(0, height - 64), boxSizing: "border-box", background: c("surfaceContainer"), color: c("onSurface"), width: "100%" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 4, padding: "0 4px", height: 64 }}>
        {slot(icon, onIcon, c("onSurface"))}
        <h1 style={{ flex: 1, minWidth: 0, margin: 0, fontSize: 22, fontWeight: 400, ...ellipsis }}>{label}</h1>
        {slot(icon2, onIcon2, c("onSurfaceVariant"))}
      </div>
    </header>
  );
}
