import type { Model } from "../../../screen2app/src/core/model.ts";
import type { Actions } from "./useEditor.ts";

type Props = { model: Model; screen: string | null; selected: string | null; act: Actions };

const nameOf = (kind: string) => kind.replace(/([A-Z])/g, " $1").toLowerCase();

/** Pages above Layers, as in every editor surveyed: structure on the left, properties on the right */
export function Pages({ model, screen, selected, act }: Props) {
  const current = model.screens.find((s) => s.id === screen) ?? model.screens[0];
  return (
    <>
      <h2>Screens</h2>
      <ul className="rows">
        {model.screens.map((s) => (
          <li key={s.id} className={s.id === current.id ? "row on" : "row"} onClick={() => act.screen(s.id)}>
            <span>{s.name}</span><small>{s.route}</small>
          </li>
        ))}
      </ul>
      <h2>Layers</h2>
      <ul className="rows tree">
        {current.nodes.map((n) => (
          <li key={n.id}>
            <div className="row group">{n.type === "list" ? `List, ${n.list.rows.length} rows` : n.parts.length > 1 ? `Group of ${n.parts.length}` : "Group"}</div>
            {(n.type === "list" ? n.list.rows : n.parts).map((p) => (
              <div key={p.id} className={p.id === selected ? "row leaf on" : "row leaf"} onClick={() => act.select(p.id)}>
                <span>{p.label || p.id}</span><small>{nameOf(p.kind)}</small>
              </div>
            ))}
          </li>
        ))}
      </ul>
    </>
  );
}
