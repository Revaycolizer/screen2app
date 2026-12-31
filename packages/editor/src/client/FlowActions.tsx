import type { Raw } from "../ops/flow.ts";
import { Icon } from "./Icon.tsx";
import type { Actions } from "./useEditor.ts";

const KINDS = ["row", "column", "grid"] as const;

type Props = { id: string; node: Raw; top: boolean; act: Actions };

/** where a container or part sits in the tree: earlier, later, inside a new row/column/grid, or out of its container */
export function FlowActions({ id, node, top, act }: Props) {
  const lift = node.box !== undefined && node.box !== "free" && !top;
  return (
    <div className="insp-sec"><h3>Structure</h3>
      {!top && <div className="insp-actions">
        <button onClick={() => act.reorder(id, -1)} title="Move earlier among its neighbours"><Icon name="up" />Earlier</button>
        <button onClick={() => act.reorder(id, 1)} title="Move later among its neighbours"><Icon name="down" />Later</button>
      </div>}
      <div className="insp-actions">{KINDS.map((k) => <button key={k} onClick={() => act.wrap(id, k)} title={`Put this inside a new ${k}`}>Wrap in {k}</button>)}</div>
      {lift && <button className="wide" onClick={() => act.ungroup(id)} title="Move what is inside out into the container around it, and remove this one"><Icon name="group" />Ungroup</button>}
    </div>
  );
}
