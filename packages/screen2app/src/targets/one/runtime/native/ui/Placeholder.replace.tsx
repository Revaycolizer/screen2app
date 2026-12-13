// Android: the glyph does not inherit the wrapper's text colour, so it is passed down.
// map and camera: placeholders the size of the design part (real maps/cameras need services).
import { Icon } from "./Icon.tsx";
import { c, r, tag, type PartProps } from "./kit.ts";

export type PlaceholderProps = PartProps & { kind: "map" | "camera"; width?: number; height?: number; label: string };

export function Placeholder({ part, kind, width = 380, height = 285, label }: PlaceholderProps) {
  const camera = kind === "camera";
  return (
    <div
      {...tag(part)}
      role="img"
      aria-label={label}
      style={{ width, maxWidth: "100%", height, borderRadius: r(16), display: "grid", placeItems: "center", background: camera ? c("inverseSurface") : c("surfaceContainerHighest"), color: camera ? c("inverseOnSurface") : c("onSurfaceVariant") }}
    >
      <Icon name={camera ? "photo_camera" : "map"} size={40} color={camera ? c("inverseOnSurface") : c("onSurfaceVariant")} />
    </div>
  );
}
