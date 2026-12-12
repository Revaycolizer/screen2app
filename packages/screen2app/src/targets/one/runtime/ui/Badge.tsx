// badge: a small error-colored dot, or a count/label pill.
import { c, tag, type PartProps } from "./kit.ts";

export function Badge({ part, label }: PartProps & { label: string }) {
  return (
    <span {...tag(part)} style={{ minWidth: label ? 16 : 6, height: label ? 16 : 6, padding: label ? "0 4px" : 0, boxSizing: "border-box", borderRadius: 8, background: c("error"), color: c("onError"), fontSize: 11, lineHeight: "16px", textAlign: "center", display: "inline-block" }}>
      {label}
    </span>
  );
}
