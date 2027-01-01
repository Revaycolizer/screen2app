// popover: a small raised card with a title and a line or two of text.
import { c, r, tag, type PartProps } from "./kit.ts";
import { raised } from "./Menu.tsx";

export type PopoverProps = PartProps & { label: string; supporting?: string | null; width?: number };

export function Popover({ part, label, supporting, width = 280 }: PopoverProps) {
  return (
    <section {...tag(part)} role="dialog" aria-label={label} style={{ ...raised, width, maxWidth: "100%", padding: 16, borderRadius: r(12) }}>
      <h2 style={{ margin: 0, fontSize: 16, fontWeight: 500 }}>{label}</h2>
      {supporting && <p style={{ margin: "8px 0 0", fontSize: 14, lineHeight: "20px", color: c("onSurfaceVariant") }}>{supporting}</p>}
    </section>
  );
}
