import type { Part } from "../../core/model.ts";
import { element } from "./jsx.ts";
import { overlaid } from "./overlaid.ts";
import { emitPart } from "./parts.ts";
import type { View } from "./screenlayout.ts";
import { tinted } from "./tint.ts";

/** a run of parts as JSX lines: the part elements, with first/middle/last for connected runs */
export function partLines(parts: Part[], s: View, labels: Record<string, string>, indent: string): { lines: string[]; ui: Set<string> } {
  const ui = new Set<string>();
  const lines = parts.map((p, i) => {
    const pos = parts.length === 1 ? "single" : i === 0 ? "first" : i === parts.length - 1 ? "last" : "middle";
    const e = emitPart(p, { frameW: s.w, screenId: s.id, pos, submitId: s.form?.submit ?? null, labels });
    ui.add(e.file).add(p.overlay ? "Overlay" : e.file);
    const t = tinted(p, element(e.component, e.props, indent + (p.overlay ? "  " : "")), indent + (p.overlay ? "  " : ""));
    if (t.tinted) ui.add("Tint");
    return overlaid(p, t.jsx, indent);
  });
  return { lines, ui };
}
