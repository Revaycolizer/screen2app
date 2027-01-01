import { boxes } from "../ops/flow.ts";
import type { Design } from "../ops/types.ts";
import { FlowActions } from "./FlowActions.tsx";
import { FlowFields } from "./FlowFields.tsx";
import { Icon } from "./Icon.tsx";
import { Seg } from "./Controls.tsx";
import type { Actions } from "./useEditor.ts";

const NAMES: Record<string, string> = { row: "Row", column: "Column", grid: "Grid", free: "Free layout" };
const KINDS = ["row", "column", "grid"];

/** a container: what kind it is, its settings at each size, where it shows, and where it sits */
export function BoxInfo({ design, id, act }: { design: Design; id: string; act: Actions }) {
  const b = boxes(design).get(id);
  if (!b) return null;
  const n = b.node;
  const count = Array.isArray(n.children) ? n.children.length : 0;
  return (
    <div className="scroll">
      <div className="insp-head"><span className="tile"><Icon name="group" size={18} /></span><div><h2>{NAMES[String(n.box)] ?? "Container"}</h2><small>{id} · {count} inside</small></div></div>
      {n.box !== "free" && <div className="insp-sec"><h3>Kind</h3><Seg value={String(n.box)} options={KINDS} onChange={(k) => act.setKind(id, k as "row" | "column" | "grid")} /></div>}
      <FlowFields key={id} id={id} node={n} act={act} />
      <FlowActions id={id} node={n} top={!b.parent} act={act} />
      <div className="insp-actions">
        <button className="danger" onClick={() => act.remove(id)} disabled={!b.parent} title={b.parent ? "Delete this container and everything in it" : "A screen needs its top container"}><Icon name="trash" />Delete</button>
      </div>
    </div>
  );
}
