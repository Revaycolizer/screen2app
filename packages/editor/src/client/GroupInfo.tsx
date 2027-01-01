import type { Raw } from "../ops/flow.ts";
import type { Design } from "../ops/types.ts";
import { isListLeaf } from "../ops/flow-list.ts";
import { FlowActions } from "./FlowActions.tsx";
import { FlowFields } from "./FlowFields.tsx";
import { Icon } from "./Icon.tsx";
import type { Actions } from "./useEditor.ts";

/** a group of parts, or a generated list, placed by a screen's container tree */
export function GroupInfo({ design, id, node, act }: { design: Design; id: string; node: Raw; act: Actions }) {
  const g = design.groups.find((x) => x.id === id);
  const n = g?.items.length ?? 0;
  return (
    <div className="scroll">
      <div className="insp-head"><span className="tile"><Icon name="group" size={18} /></span><div><h2>{n === 1 ? "Group" : `Group of ${n}`}</h2><small>{id}</small></div></div>
      <FlowFields key={id} id={id} node={node} act={act} list={isListLeaf(design, id)} />
      <FlowActions id={id} node={node} top={false} act={act} />
      <div className="insp-actions"><button className="danger" onClick={() => act.remove(id)}><Icon name="trash" />Delete</button></div>
    </div>
  );
}
