// listItem, read-only: the kit's ListItem without state or handlers, so it can be drawn on the server and ship no JavaScript.
// A row that goes somewhere is a link (see StaticFeed's `Linked`).
import { Icon } from "./Icon.tsx";
import { c, ellipsis, runRadius, tag, type PartProps, type RunPos } from "./kit.ts";

export type ListItemStaticProps = PartProps & { label: string; supporting?: string | null; icon?: string | null; icon2?: string | null; pos?: RunPos };

export function ListItemStatic({ part, label, supporting, icon, icon2, pos = "single" }: ListItemStaticProps) {
  return (
    <div {...tag(part)} style={{ display: "flex", alignItems: "center", gap: 16, padding: "0 16px", height: 72, boxSizing: "border-box", width: "100%", background: c("surfaceContainerLow"), color: c("onSurface"), borderRadius: runRadius(pos, "y", 20, 4) }}>
      {icon && (
        <span style={{ width: 40, height: 40, borderRadius: 20, background: c("primaryContainer"), color: c("onPrimaryContainer"), display: "grid", placeItems: "center", flex: "0 0 auto" }}>
          <Icon name={icon} size={22} />
        </span>
      )}
      <span style={{ flex: 1, minWidth: 0 }}>
        {label && <span style={{ display: "block", fontSize: 16, lineHeight: "22px", ...ellipsis }}>{label}</span>}
        {supporting && <span style={{ display: "block", fontSize: 13, lineHeight: "20px", marginTop: 1, color: c("onSurfaceVariant"), ...ellipsis }}>{supporting}</span>}
      </span>
      <Icon name={icon2} size={22} color={c("onSurfaceVariant")} />
    </div>
  );
}
