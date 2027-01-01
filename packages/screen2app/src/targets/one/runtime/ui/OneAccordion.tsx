// accordion, drawn by One's own Accordion (`one/ui`), skinned like the kit's.
import * as UI from "one/ui";
import { useState } from "react";
import { Icon } from "./Icon.tsx";
import { body, box, chevron, head, type AccordionProps } from "./Accordion.tsx";
import { c, tag } from "./kit.ts";

export function OneAccordion({ part, sections, open = null }: AccordionProps) {
  const [on, setOn] = useState<number | null>(open);
  return (
    <UI.Accordion.Root {...tag(part)} value={on === null ? [] : [String(on)]} onValueChange={(v: string[]) => setOn(v.length ? Number(v[v.length - 1]) : null)} style={{ width: "100%" }}>
      {sections.map((s, i) => (
        <UI.Accordion.Item key={i} value={String(i)} style={box(i, sections.length)}>
          <UI.Accordion.Header style={{ margin: 0 }}>
            <UI.Accordion.Trigger style={head}>
              {s.title}<span style={chevron(on === i)}><Icon name="expand_more" color={c("onSurfaceVariant")} /></span>
            </UI.Accordion.Trigger>
          </UI.Accordion.Header>
          <UI.Accordion.Panel style={body}>{s.text}</UI.Accordion.Panel>
        </UI.Accordion.Item>
      ))}
    </UI.Accordion.Root>
  );
}
