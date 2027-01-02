import type { ReactElement } from "react";
import type { Flow, Size } from "../../../screen2app/src/core/flow-model.ts";
import type { Screen } from "../../../screen2app/src/core/model.ts";
import { declFor, gridDecl } from "../../../screen2app/src/targets/one/flowcss.ts";
import { FlowScreen } from "../../../screen2app/src/targets/one/runtime/ui/FlowScreen.tsx";
import type { Style } from "./styleVars.ts";
import { drawNode, drawPart, posOf, type View } from "./draw.tsx";
import type { Actions } from "./live.ts";

/** CSS declarations as React style: the very rules the export writes for this size, so the canvas cannot drift from the app */
const styleOf = (d: Record<string, string>): Style =>
  Object.fromEntries(Object.entries(d).map(([k, v]) => [k.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase()), v]));

/** a screen of containers at one size: the same tree the export writes, with this size's rules applied */
export function drawFlow(s: Screen, size: Size, frame: { w: number; h: number }, live?: Actions): ReactElement {
  const view: View = { id: s.id, w: frame.w, form: s.form, live };
  const draw = (n: Flow, root: boolean): ReactElement => {
    const style = styleOf(declFor(n, size, root));
    if (n.type === "leaf") {
      const parts = n.node.type === "list" ? n.node.list.rows : n.node.parts;
      const grid = n.node.type === "list" ? styleOf(gridDecl(n, size, n.node.list.columns)) : {};
      return <div key={n.id} data-group={n.id} style={{ ...style, ...grid }}>{parts.map((p, i) => drawPart(p, view, posOf(i, parts.length)))}</div>;
    }
    const inner = n.type === "free" ? n.children.flatMap((c) => (c.type === "leaf" ? [drawNode(c.node, { ...view, w: n.w })] : [])) : n.children.map((c) => draw(c, false));
    return <div key={n.id} data-box={n.id} style={style}>{inner}</div>;
  };
  return <FlowScreen id={s.id} bg={s.bg} label={s.name} height={frame.h}>{draw(s.flow!.root, true)}</FlowScreen>;
}
