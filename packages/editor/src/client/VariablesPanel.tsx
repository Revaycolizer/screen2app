import { colorList, freeName } from "../ops/colors.ts";
import type { Design } from "../ops/types.ts";
import { Icon } from "./Icon.tsx";
import { VariableRow } from "./VariableRow.tsx";
import type { Actions } from "./useEditor.ts";

/** the design's colour variables, listed and edited in the side panel: name a colour once, then pick it in any component's colour prop */
export function VariablesPanel({ design, act }: { design: Design; act: Actions }) {
  const colors = colorList(design);
  return (
    <div className="side">
      <div className="sec-h">Color variables<span className="adds"><button className="ib" onClick={() => act.setColor(freeName(design), { light: "#116a5e" })} title="Add a color variable" aria-label="Add a color variable"><Icon name="plus" /></button></span></div>
      {colors.length === 0
        ? <p className="insp-note">No variables yet. Add one with +, then choose it in a component's colour prop. It becomes var(--color-name) in the app.</p>
        : <ul className="vars">{colors.map(([n, v]) => <VariableRow key={n} name={n} v={v} design={design} act={act} />)}</ul>}
    </div>
  );
}
