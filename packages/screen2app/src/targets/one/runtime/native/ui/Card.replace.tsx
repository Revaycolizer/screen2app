// Android: the outer element does not clip (overflow: hidden), so its shadow draws; the picture area keeps its own clip.
// card: media area (picture or icon on primaryContainer), title and body text.
import { Icon } from "./Icon.tsx";
import { c, r, shadow, tag, type PartProps, type Press } from "./kit.ts";

export type CardProps = PartProps & {
  label: string;
  supporting?: string | null;
  icon?: string | null;
  variant?: string;
  height?: number;
  noImage?: boolean;
  src?: string | null;
  fill?: string | null;
  onPress?: Press;
};

export function Card({ part, label, supporting, icon, variant = "filled", height = 223, noImage, src, fill, onPress }: CardProps) {
  const bg = fill ?? (variant === "elevated" ? "surfaceContainerLow" : variant === "outlined" ? "surface" : "surfaceContainerHighest");
  return (
    <article
      {...tag(part)}
      role={onPress ? "link" : undefined}
      tabIndex={onPress ? 0 : undefined}
      aria-label={onPress ? label : undefined}
      onClick={onPress}
      style={{
        display: "flex", flexDirection: "column", gap: 16, padding: 20, boxSizing: "border-box", width: "100%",
        height, borderRadius: r(16), background: c(bg), color: c("onSurface"), cursor: onPress ? "pointer" : "default",
        border: variant === "outlined" ? `1px solid ${c("outlineVariant")}` : "none",
        boxShadow: variant === "elevated" ? shadow.low : "none",
      }}
    >
      {!noImage && (
        <div style={{ flex: 1, minHeight: 0, borderRadius: r(14), background: c("primaryContainer"), color: c("onPrimaryContainer"), display: "grid", placeItems: "center", overflow: "hidden" }}>
          {src ? <img src={src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <Icon name={icon} size={34} />}
        </div>
      )}
      <div style={{ paddingBottom: 12 }}>
        <div style={{ fontSize: 16, fontWeight: 600 }}>{label}</div>
        {supporting && <div style={{ fontSize: 13, color: c("onSurfaceVariant"), marginTop: 6 }}>{supporting}</div>}
      </div>
    </article>
  );
}
