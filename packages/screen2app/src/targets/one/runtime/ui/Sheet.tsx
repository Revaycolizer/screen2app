// sheet: a panel that rises from the bottom, with a drag handle, a title, a line of text and a list of actions.
import { c, r, tag, type PartProps } from "./kit.ts";
import { MenuRows, raised, type MenuItem } from "./Menu.tsx";

export type SheetProps = PartProps & { label: string; supporting?: string | null; items: MenuItem[]; width?: number; onTab?: (i: number) => void };

export function Sheet({ part, label, supporting, items, width = 412, onTab }: SheetProps) {
  return (
    <section {...tag(part)} role="dialog" aria-label={label} style={{ ...raised, background: c("surfaceContainerLow"), width, maxWidth: "100%", padding: "12px 0 16px", borderRadius: `${r(28)} ${r(28)} 0 0` }}>
      <div aria-hidden="true" style={{ width: 32, height: 4, borderRadius: 2, margin: "0 auto 12px", background: c("onSurfaceVariant"), opacity: 0.4 }} />
      <h2 style={{ margin: "0 24px", fontSize: 20, fontWeight: 500 }}>{label}</h2>
      {supporting && <p style={{ margin: "4px 24px 0", fontSize: 14, lineHeight: "20px", color: c("onSurfaceVariant") }}>{supporting}</p>}
      <div style={{ marginTop: 8 }}><MenuRows items={items} onTab={onTab} /></div>
    </section>
  );
}
