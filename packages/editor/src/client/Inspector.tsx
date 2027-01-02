import { locate } from "../ops/find.ts";
import { boxes } from "../ops/flow.ts";
import { locateNode } from "../ops/flow-tree.ts";
import { FlowActions } from "./FlowActions.tsx";
import { FlowFields } from "./FlowFields.tsx";
import { BoxInfo } from "./BoxInfo.tsx";
import { GroupInfo } from "./GroupInfo.tsx";
import { CustomProps } from "./CustomProps.tsx";
import { PartColors } from "./PartColors.tsx";
import { PartItems } from "./PartItems.tsx";
import { PartLinks } from "./PartLinks.tsx";
import type { Design } from "../ops/types.ts";
import { Prop, Seg, Switch } from "./Controls.tsx";
import { coerce, fieldsFor, VARIANTS, type Field } from "./fields.ts";
import { Icon } from "./Icon.tsx";
import { Overview, type LayoutCtl } from "./Overview.tsx";
import { words } from "./kinds.ts";
import type { Actions } from "./useEditor.ts";

const LOOK = new Set(["select", "bool"]);

type Props = { design: Design; selected: string | null; screenId: string | null; act: Actions; onRemoveScreen: () => void; lc: LayoutCtl };

export function Inspector({ design, selected, screenId, act, onRemoveScreen, lc }: Props) {
  const found = selected ? locate(design, selected) : null;
  if (!found && selected && boxes(design).has(selected)) return <BoxInfo design={design} id={selected} act={act} />;
  const grp = !found && selected ? locateNode(design, selected) : null;
  if (grp && selected) return <GroupInfo design={design} id={selected} node={grp.node} act={act} />;
  if (!found) return <div className="scroll"><Overview design={design} screenId={screenId} act={act} onRemoveScreen={onRemoveScreen} lc={lc} /></div>;
  const { item, group } = found;
  const fields = fieldsFor(item.kind);
  const placed = locateNode(design, item.id); // set by a screen's container tree: no position of its own
  const put = (f: Field) => (v: string | boolean) => act.set(item.id, f.key, coerce(f, v));
  const look = fields.filter((f) => LOOK.has(f.type));
  return (
    <div className="scroll">
      <div className="insp-head"><span className="tile"><Icon kind={item.kind} size={18} /></span><div><h2>{String(item.label || words(item.kind))}</h2><small>{item.kind} · {item.id}</small></div></div>
      {fields.some((f) => !LOOK.has(f.type)) && <div className="insp-sec"><h3>Content</h3>
        {fields.filter((f) => !LOOK.has(f.type)).map((f) => <Prop key={f.key} label={f.label}><input type={f.type === "number" ? "number" : "text"} value={item[f.key] == null ? "" : String(item[f.key])} onChange={(e) => put(f)(e.target.value)} /></Prop>)}
      </div>}
      {look.length > 0 && <div className="insp-sec"><h3>Appearance</h3>
        {look.map((f) => f.type === "select"
          ? <Seg key={f.key} value={String(item[f.key] ?? "filled")} options={VARIANTS} onChange={put(f)} />
          : <Prop key={f.key} label={f.label}><Switch on={item[f.key] === true} label={f.label} onChange={put(f)} /></Prop>)}
      </div>}
      <CustomProps design={design} item={item} act={act} />
      <PartColors design={design} item={item} act={act} />
      <PartItems item={item} act={act} />
      <PartLinks design={design} item={item} act={act} />
      {placed ? <><FlowFields key={item.id} id={item.id} node={placed.node} act={act} /><FlowActions id={item.id} node={placed.node} top={false} act={act} /></> : (
      <div className="insp-sec"><h3>Position</h3>
        <div className="pair">
          <label><span>X</span><input type="number" value={group.x} onChange={(e) => act.move(group.id, Number(e.target.value), group.y)} /></label>
          <label><span>Y</span><input type="number" value={group.y} onChange={(e) => act.move(group.id, group.x, Number(e.target.value))} /></label>
        </div>
        {group.items.length > 1 && <p className="insp-note">Moves all {group.items.length} items of this group together.</p>}
      </div>
      )}
      <div className="insp-actions">
        <button onClick={() => act.duplicate(item.id)}><Icon name="copy" />Duplicate</button>
        <button className="danger" onClick={() => act.remove(item.id)}><Icon name="trash" />Delete</button>
      </div>
    </div>
  );
}
