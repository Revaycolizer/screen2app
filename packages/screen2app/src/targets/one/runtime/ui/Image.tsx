// image: a square picture from the design's `src`, or an icon placeholder.
import { Icon } from "./Icon.tsx";
import { c, r, tag, type PartProps } from "./kit.ts";

export type ImageProps = PartProps & { src?: string | null; size?: number; label?: string };

export function Image({ part, src, size = 200, label }: ImageProps) {
  return (
    <div {...tag(part)} style={{ width: size, height: size, maxWidth: "100%", borderRadius: r(16), overflow: "hidden", background: c("surfaceContainerHighest"), color: c("onSurfaceVariant"), display: "grid", placeItems: "center" }}>
      {src ? <img src={src} alt={label ?? ""} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <Icon name="image" size={48} />}
    </div>
  );
}
