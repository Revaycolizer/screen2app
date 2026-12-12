// text: a line of text at the design's font size.
import { c, tag, type PartProps } from "./kit.ts";

export type TextProps = PartProps & { label: string; size?: number | null; bold?: boolean };

export function Text({ part, label, size, bold }: TextProps) {
  const fs = size ?? 28;
  return (
    <p {...tag(part)} style={{ margin: 0, fontSize: fs, lineHeight: 1.3, fontWeight: bold ? 600 : 400, color: c("onSurface"), whiteSpace: "nowrap" }}>
      {label}
    </p>
  );
}
