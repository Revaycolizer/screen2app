// Which text field closes each screen: the Android keyboard shows "done" there and "next" on the others.
import type { Model } from "../../../core/model.ts";
import { packRows } from "./anchors.ts";

/** the last text field of every screen in reading order (top to bottom, then left to right) */
export function lastTextFields(model: Model): string[] {
  const out: string[] = [];
  for (const screen of model.screens) {
    const found: { id: string; y: number; x: number }[] = [];
    for (const node of screen.nodes) {
      if (node.type !== "group") continue;
      for (const part of node.parts) if (part.kind === "textField") found.push({ id: part.id, y: node.box.y, x: node.box.x });
    }
    found.sort((a, b) => a.y - b.y || a.x - b.x);
    const last = found[found.length - 1];
    if (last) out.push(last.id);
  }
  return out.sort();
}

/** the generated native/fieldorder.ts */
export function fieldOrderSource(model: Model): string {
  const rows = packRows(lastTextFields(model).map((id) => `${JSON.stringify(id)}: true,`)).map((r) => `${r}\n`).join("");
  return `// Generated from the design: the last text field of each screen.\nexport const lastField: Record<string, true> = {\n${rows}};\n`;
}
