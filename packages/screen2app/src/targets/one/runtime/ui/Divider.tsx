// divider: a hairline in the outlineVariant role, centered in its 16dp slot.
import { c, tag, type PartProps } from "./kit.ts";

export function Divider({ part }: PartProps) {
  return (
    <div {...tag(part)} role="separator" style={{ height: 16, width: "100%", display: "flex", alignItems: "center" }}>
      <span style={{ height: 1, width: "100%", background: c("outlineVariant") }} />
    </div>
  );
}
