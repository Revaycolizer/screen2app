import type { Flow } from "../../../screen2app/src/core/flow-model.ts";
import { Icon } from "./Icon.tsx";
import { words } from "./kinds.ts";

type Props = { flow: Flow; selected: string | null; shut: Set<string>; find: string; onSelect: (id: string) => void; onToggle: (id: string) => void };

const NAMES = { row: "Row", column: "Column", grid: "Grid", free: "Free" } as const;
const text = (f: Flow) => (f.type === "leaf" ? (f.node.type === "list" ? ["list", ...f.node.list.rows.map((r) => r.label)] : f.node.parts.flatMap((p) => [p.label, p.kind, p.id])).join(" ") : "").toLowerCase();
const shown = (f: Flow, q: string): boolean => !q || text(f).includes(q) || (f.type !== "leaf" && f.children.some((c) => shown(c, q)));
/** the sizes a node is hidden at, for its row */
const hidden = (f: Flow) => (f.show ? ["phone", "tablet", "desktop"].filter((s) => !f.show!.includes(s as never)).join(", ") : "");

/** the screen's tree: containers that open and close, parts and lists under them */
export function FlowTree({ flow, selected, shut, find, onSelect, onToggle }: Props) {
  if (!shown(flow, find)) return null;
  const off = hidden(flow);
  if (flow.type === "leaf") {
    const n = flow.node;
    const parts = n.type === "list" ? n.list.rows : n.parts;
    const one = parts.length === 1 ? parts[0] : null;
    const id = one ? one.id : n.id;
    return (
      <li className={(id === selected ? "row on" : "row") + (off ? " dim" : "")} onClick={(e) => { e.stopPropagation(); if (one) onSelect(one.id); }} title={off ? `Hidden on ${off}` : undefined}>
        <Icon kind={one ? one.kind : "listItem"} /><span>{one ? one.label || words(one.kind) : n.type === "list" ? `List · ${parts.length} rows` : `Group · ${parts.length} parts`}</span><small>{off ? `not ${off}` : one ? words(one.kind) : ""}</small>
      </li>
    );
  }
  const open = !shut.has(flow.id) || !!find;
  const kind = flow.type === "free" ? "free" : flow.kind;
  return (
    <li>
      <div className={(flow.id === selected ? "row head on" : "row head") + (off ? " dim" : "")} onClick={() => onSelect(flow.id)}>
        <button className="ib" aria-label={open ? "Collapse" : "Expand"} onClick={(e) => { e.stopPropagation(); onToggle(flow.id); }}><Icon name="down" size={12} /></button>
        <Icon name="group" /><span>{NAMES[kind]}</span><small>{off ? `not ${off}` : `${flow.children.length}`}</small>
      </div>
      {open && <ul className="rows">{flow.children.map((c) => <FlowTree key={c.id} flow={c} selected={selected} shut={shut} find={find} onSelect={onSelect} onToggle={onToggle} />)}</ul>}
    </li>
  );
}
