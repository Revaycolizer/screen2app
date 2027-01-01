// accordion: sections that open one at a time; a section is a title row with a chevron and a body of text.
import { useState } from "react";
import { Icon } from "./Icon.tsx";
import { c, r, resetButton, tag, type PartProps } from "./kit.ts";

export type Section = { title: string; text: string };
export type AccordionProps = PartProps & { sections: Section[]; open?: number | null };

export const head = { ...resetButton, justifyContent: "space-between", width: "100%", height: 56, padding: "0 16px", border: "none", background: "transparent", color: c("onSurface"), fontSize: 16, fontWeight: 500, textAlign: "left" } as const;
export const body = { padding: "0 16px 16px", color: c("onSurfaceVariant"), fontSize: 14, lineHeight: "20px" } as const;
export const box = (i: number, n: number) => ({ background: c("surfaceContainerLow"), borderTop: i ? `1px solid ${c("outlineVariant")}` : "none", borderRadius: `${i === 0 ? r(16) : 0} ${i === 0 ? r(16) : 0} ${i === n - 1 ? r(16) : 0} ${i === n - 1 ? r(16) : 0}` }) as const;
export const chevron = (on: boolean) => ({ display: "inline-flex", transform: on ? "rotate(180deg)" : "none" }) as const;

export function Accordion({ part, sections, open = null }: AccordionProps) {
  const [on, setOn] = useState<number | null>(open);
  return (
    <div {...tag(part)} style={{ width: "100%" }}>
      {sections.map((s, i) => (
        <div key={i} style={box(i, sections.length)}>
          <button type="button" aria-expanded={on === i} onClick={() => setOn(on === i ? null : i)} style={head}>
            {s.title}<span style={chevron(on === i)}><Icon name="expand_more" color={c("onSurfaceVariant")} /></span>
          </button>
          {on === i && <div style={body}>{s.text}</div>}
        </div>
      ))}
    </div>
  );
}
