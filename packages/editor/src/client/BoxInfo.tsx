import { FIELDS } from "../../../screen2app/src/core/flow-model.ts";
import { boxes } from "../ops/flow.ts";
import type { Design } from "../ops/types.ts";
import { Icon } from "./Icon.tsx";
import type { Actions } from "./useEditor.ts";

type Raw = Record<string, unknown>;
const show = (o: Raw) => FIELDS.filter((k) => o[k] !== undefined).map((k) => `${k} ${String(o[k])}`).join(" · ") || "none set";
const NAMES: Record<string, string> = { row: "Row", column: "Column", grid: "Grid", free: "Free layout" };

/** a container, as the file holds it: what it sets at Phone and from each larger size up */
export function BoxInfo({ design, id, act }: { design: Design; id: string; act: Actions }) {
  const b = boxes(design).get(id);
  if (!b) return null;
  const n = b.node;
  const at = (n.at ?? {}) as Record<string, Raw>;
  const count = Array.isArray(n.children) ? n.children.length : 0;
  return (
    <div className="scroll">
      <div className="insp-head"><span className="tile"><Icon name="group" size={18} /></span><div><h2>{NAMES[String(n.box)] ?? "Container"}</h2><small>{id} · {count} inside</small></div></div>
      <div className="insp-sec"><h3>Settings</h3>
        <dl className="facts"><dt>Phone</dt><dd>{show(n)}</dd>{(["tablet", "desktop"] as const).map((z) => at[z] && <><dt key={z}>{z[0].toUpperCase() + z.slice(1)}</dt><dd>{show(at[z])}</dd></>)}<dt>Shown on</dt><dd>{Array.isArray(n.show) ? n.show.join(", ") : "every size"}</dd></dl>
      </div>
      <div className="insp-actions">
        <button className="danger" onClick={() => act.remove(id)} disabled={!b.parent} title={b.parent ? "Delete this container and everything in it" : "A screen needs its top container"}><Icon name="trash" />Delete</button>
      </div>
    </div>
  );
}
