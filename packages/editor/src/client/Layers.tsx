import { useState } from "react";
import type { Size } from "../../../screen2app/src/core/flow-model.ts";
import type { Model, Part } from "../../../screen2app/src/core/model.ts";
import { FlowLayers } from "./FlowLayers.tsx";
import { Icon } from "./Icon.tsx";
import { words } from "./kinds.ts";
import type { Actions } from "./useEditor.ts";

type Props = { model: Model; screen: string | null; layout: "phone" | "large"; size: Size; selected: string | null; act: Actions; onAddScreen: () => void; onAddFlow: () => void; onLarge: () => void };

const matches = (p: Part, q: string) => !q || `${p.label} ${p.kind} ${p.id}`.toLowerCase().includes(q);

/** Screens above Layers: structure on the left, properties on the right. Every row has an icon and a name. */
export function Layers({ model, screen, layout, size, selected, act, onAddScreen, onAddFlow, onLarge }: Props) {
  const [q, setQ] = useState("");
  const [shut, setShut] = useState<Set<string>>(new Set());
  const current = model.screens.find((s) => s.id === screen) ?? model.screens[0];
  const nodes = (layout === "large" && current.large ? current.large : current).nodes;
  const find = q.trim().toLowerCase();
  const toggle = (id: string) => setShut((x) => { const n = new Set(x); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const leaf = (p: Part, child: boolean) => (
    <li key={p.id} className={(p.id === selected ? "row on" : "row") + (child ? " child" : "")} onClick={() => act.select(p.id)}>
      <Icon kind={p.kind} /><span>{p.label || words(p.kind)}</span><small>{words(p.kind)}</small>
    </li>
  );
  return (
    <div className="side">
      <label className="search"><Icon name="search" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search layers" aria-label="Search layers" /></label>
      <div className="sec-h">Screens<span className="adds"><button className="ib" onClick={onAddFlow} title="Add a responsive screen (containers that change with the window)" aria-label="Add a responsive screen"><Icon name="group" /></button><button className="ib" onClick={onAddScreen} title="Add a screen" aria-label="Add a screen"><Icon name="plus" /></button></span></div>
      <ul className="rows">
        {model.screens.map((s) => (
          <li key={s.id} className={s.id === current.id ? "row on" : "row"} onClick={() => act.screen(s.id)}><Icon name="phone" /><span>{s.name}</span><small>{s.route}</small></li>
        ))}
      </ul>
      <div className="sec-h">Layers · {current.name}</div>
      {current.flow ? <FlowLayers screen={current} size={size} selected={selected} find={find} onSize={act.size} onSelect={act.select} onMove={act.moveNode} /> : (
      <>
      <div className="seg" role="group" aria-label="Layout">
        <button className={layout === "phone" ? "seg-b on" : "seg-b"} aria-pressed={layout === "phone"} onClick={() => act.layout("phone")} title="Edit the phone layout">Phone</button>
        <button className={layout === "large" ? "seg-b on" : "seg-b"} aria-pressed={layout === "large"} onClick={onLarge} title={current.large ? "Edit the large layout" : "Add a large layout, a copy of the phone one to start from"}>{current.large ? "Large" : "Large +"}</button>
      </div>
      <ul className="rows">
        {nodes.map((n) => {
          const parts: Part[] = (n.type === "list" ? n.list.rows : n.parts).filter((p) => matches(p, find));
          if (!parts.length) return null;
          if (n.type !== "list" && parts.length === 1 && n.parts.length === 1) return leaf(parts[0], false);
          const title = n.type === "list" ? `List · ${n.list.rows.length} rows` : `Group · ${n.parts.length} parts`;
          const open = !shut.has(n.id) || !!find;
          return (
            <li key={n.id}>
              <div className="row head" onClick={() => toggle(n.id)}><Icon name="down" size={12} /><Icon kind={n.type === "list" ? "listItem" : undefined} name={n.type === "list" ? undefined : "group"} /><span>{title}</span></div>
              {open && <ul className="rows">{parts.map((p) => leaf(p, true))}</ul>}
            </li>
          );
        })}
      </ul>
      {find && !nodes.some((n) => (n.type === "list" ? n.list.rows : n.parts).some((p) => matches(p, find))) && <p className="empty">No layer matches “{q}”.</p>}
      </>
      )}
    </div>
  );
}
