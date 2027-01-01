import { useState, type DragEvent } from "react";
import type { Flow } from "../../../screen2app/src/core/flow-model.ts";
import { Icon } from "./Icon.tsx";
import { words } from "./kinds.ts";

type Where = "before" | "after" | "inside";
type Props = { flow: Flow; selected: string | null; shut: Set<string>; find: string; onSelect: (id: string) => void; onToggle: (id: string) => void; onMove: (id: string, target: string, where: Where) => void; drag?: Drag };
type Drag = { id: string | null; set: (id: string | null) => void };

const NAMES = { row: "Row", column: "Column", grid: "Grid", free: "Free" } as const;
const text = (f: Flow) => (f.type === "leaf" ? (f.node.type === "list" ? ["list", ...f.node.list.rows.map((r) => r.label)] : f.node.parts.flatMap((p) => [p.label, p.kind, p.id])).join(" ") : "").toLowerCase();
const shown = (f: Flow, q: string): boolean => !q || text(f).includes(q) || (f.type !== "leaf" && f.children.some((c) => shown(c, q)));
/** the sizes a node is hidden at, for its row */
const hidden = (f: Flow) => (f.show ? ["phone", "tablet", "desktop"].filter((s) => !f.show!.includes(s as never)).join(", ") : "");

/** the screen's tree: containers that open and close, parts and lists under them */
/** where on a row a drop lands: the top quarter is before it, the bottom quarter after it, the middle inside it (containers) */
const zone = (e: DragEvent, box: boolean): Where => { const r = e.currentTarget.getBoundingClientRect(); const y = (e.clientY - r.top) / r.height; return y < 0.25 ? "before" : y > 0.75 || !box ? "after" : "inside"; };

export function FlowTree(props: Props) {
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<{ id: string; where: Where } | null>(null);
  const drag = props.drag ?? { id: dragging, set: setDragging };
  const { flow, selected, shut, find, onSelect, onToggle, onMove } = props;
  if (!shown(flow, find)) return null;
  const target = flow.type === "leaf" ? (flow.node.type === "group" && flow.node.parts.length === 1 ? flow.node.parts[0].id : flow.node.id) : flow.id;
  const dnd = target ? {
    draggable: !!drag && (flow.type === "leaf" || flow.id !== undefined),
    onDragStart: (e: DragEvent) => { e.stopPropagation(); e.dataTransfer.setData("text/plain", target); drag.set(target); },
    onDragEnd: () => { drag.set(null); setOver(null); },
    onDragOver: (e: DragEvent) => { if (drag.id && drag.id !== target) { e.preventDefault(); e.stopPropagation(); setOver({ id: target, where: zone(e, flow.type !== "leaf") }); } },
    onDrop: (e: DragEvent) => { e.preventDefault(); e.stopPropagation(); if (drag.id && drag.id !== target) onMove(drag.id, target, zone(e, flow.type !== "leaf")); drag.set(null); setOver(null); },
  } : {};
  const mark = over && over.id === target ? " drop-" + over.where : "";
  const off = hidden(flow);
  if (flow.type === "leaf") {
    const n = flow.node;
    const parts = n.type === "list" ? n.list.rows : n.parts;
    const one = parts.length === 1 ? parts[0] : null;
    const id = one ? one.id : n.id;
    return (
      <li {...dnd} className={(id === selected ? "row on" : "row") + (off ? " dim" : "") + mark} onClick={(e) => { e.stopPropagation(); onSelect(id); }} title={off ? `Hidden on ${off}` : undefined}>
        <Icon kind={one ? one.kind : "listItem"} /><span>{one ? one.label || words(one.kind) : n.type === "list" ? `List · ${parts.length} rows` : `Group · ${parts.length} parts`}</span><small>{off ? `not ${off}` : one ? words(one.kind) : ""}</small>
      </li>
    );
  }
  const open = !shut.has(flow.id) || !!find;
  const kind = flow.type === "free" ? "free" : flow.kind;
  return (
    <li>
      <div {...dnd} className={(flow.id === selected ? "row head on" : "row head") + (off ? " dim" : "") + mark} onClick={() => onSelect(flow.id)}>
        <button className="ib" aria-label={open ? "Collapse" : "Expand"} onClick={(e) => { e.stopPropagation(); onToggle(flow.id); }}><Icon name="down" size={12} /></button>
        <Icon name="group" /><span>{NAMES[kind]}</span><small>{off ? `not ${off}` : `${flow.children.length}`}</small>
      </div>
      {open && <ul className="rows">{flow.children.map((c) => <FlowTree key={c.id} flow={c} selected={selected} shut={shut} find={find} onSelect={onSelect} onToggle={onToggle} onMove={onMove} drag={drag} />)}</ul>}
    </li>
  );
}
