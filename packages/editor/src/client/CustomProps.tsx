import { setProblems, type Value } from "../ops/custom.ts";
import { Pick } from "./Pick.tsx";
import { componentFor } from "../ops/custom.ts";
import type { Design, Item } from "../ops/types.ts";
import { ColorProp } from "./ColorProp.tsx";
import { Prop } from "./Controls.tsx";
import type { Actions } from "./useEditor.ts";

const SET = (item: Item) => ((item.props as Record<string, Value> | undefined) ?? {});

/** the values of a component's own props, one control per declared type; an empty field puts the default back */
export function CustomProps({ design, item, act }: { design: Design; item: Item; act: Actions }) {
  const found = componentFor(design, item);
  if (!found) return null;
  const { comp, name } = found;
  const entries = Object.entries(comp.props);
  const given = SET(item);
  const put = (k: string, v: Value | null) => act.setCustomProp(item.id, k, v);
  return (
    <div className="insp-sec"><h3>{name}</h3>
      {entries.length === 0 && <p className="insp-note">This component takes no props. Declare them in the design's components block.</p>}
      {entries.map(([k, d]) => {
        const v = given[k] ?? d.default;
        const id = `cp-${item.id}-${k}`;
        return (
          <Prop key={k} label={d.label ?? k}>
            {d.type === "boolean" && <input id={id} type="checkbox" aria-label={d.label ?? k} checked={v === true} onChange={(e) => put(k, e.target.checked)} />}
            {d.type === "text" && <input id={id} aria-label={d.label ?? k} value={typeof v === "string" ? v : ""} onChange={(e) => put(k, e.target.value === "" ? null : e.target.value)} />}
            {d.type === "number" && <input id={id} type="number" aria-label={d.label ?? k} value={typeof v === "number" ? v : ""} onChange={(e) => put(k, e.target.value === "" ? null : Number(e.target.value))} />}
            {d.type === "color" && <ColorProp design={design} id={id} label={d.label ?? k} value={typeof v === "string" ? v : "#000000"} onChange={(x) => put(k, x)} />}
            {d.type === "choice" && <Pick id={id} label={d.label ?? k} value={typeof v === "string" ? v : ""} onChange={(x) => put(k, x === "" ? null : x)} options={[...(d.default === undefined ? [{ value: "", label: "Not set" }] : []), ...(d.options ?? []).map((o) => ({ value: o, label: o }))]} />}
          </Prop>
        );
      })}
      {setProblems(comp, item.props).map((p) => <p key={p} className="insp-note">{p}</p>)}
    </div>
  );
}
