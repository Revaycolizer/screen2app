import { locate } from "../ops/find.ts";
import type { Design } from "../ops/types.ts";
import { Prop, Seg, Switch } from "./Controls.tsx";
import { coerce, fieldsFor, VARIANTS, type Field } from "./fields.ts";
import { Icon } from "./Icon.tsx";
import { words } from "./kinds.ts";
import type { Actions } from "./useEditor.ts";

const LOOK = new Set(["select", "bool"]);

function Overview({ design }: { design: Design }) {
  const parts = design.groups.reduce((n, g) => n + g.items.length, 0);
  return (
    <>
      <div className="insp-head"><span className="tile"><Icon name="design" size={18} /></span><div><h2>Design</h2><small>{String(design.title ?? "untitled")}</small></div></div>
      <div className="insp-sec"><h3>Overview</h3><dl className="facts"><dt>Screens</dt><dd>{design.frames.length}</dd><dt>Groups</dt><dd>{design.groups.length}</dd><dt>Parts</dt><dd>{parts}</dd></dl></div>
      <div className="insp-sec"><h3>Get started</h3>
        <ul className="hint-list"><li><kbd>click</kbd>a part on the canvas to edit it</li><li><kbd>I</kbd>insert a part</li><li><kbd>Ctrl Z</kbd>undo</li><li><kbd>Ctrl S</kbd>save</li></ul></div>
    </>
  );
}

export function Inspector({ design, selected, act }: { design: Design; selected: string | null; act: Actions }) {
  const found = selected ? locate(design, selected) : null;
  if (!found) return <div className="scroll"><Overview design={design} /></div>;
  const { item, group } = found;
  const fields = fieldsFor(item.kind);
  const put = (f: Field) => (v: string | boolean) => act.set(item.id, f.key, coerce(f, v));
  const look = fields.filter((f) => LOOK.has(f.type));
  return (
    <div className="scroll">
      <div className="insp-head"><span className="tile"><Icon kind={item.kind} size={18} /></span><div><h2>{String(item.label || words(item.kind))}</h2><small>{item.kind} · {item.id}</small></div></div>
      <div className="insp-sec"><h3>Content</h3>
        {fields.filter((f) => !LOOK.has(f.type)).map((f) => <Prop key={f.key} label={f.label}><input type={f.type === "number" ? "number" : "text"} value={item[f.key] == null ? "" : String(item[f.key])} onChange={(e) => put(f)(e.target.value)} /></Prop>)}
      </div>
      {look.length > 0 && <div className="insp-sec"><h3>Appearance</h3>
        {look.map((f) => f.type === "select"
          ? <Seg key={f.key} value={String(item[f.key] ?? "filled")} options={VARIANTS} onChange={put(f)} />
          : <Prop key={f.key} label={f.label}><Switch on={item[f.key] === true} label={f.label} onChange={put(f)} /></Prop>)}
      </div>}
      <div className="insp-sec"><h3>Position</h3>
        <div className="pair">
          <label><span>X</span><input type="number" value={group.x} onChange={(e) => act.move(group.id, Number(e.target.value), group.y)} /></label>
          <label><span>Y</span><input type="number" value={group.y} onChange={(e) => act.move(group.id, group.x, Number(e.target.value))} /></label>
        </div>
        {group.items.length > 1 && <p className="insp-note">Moves all {group.items.length} items of this group together.</p>}
      </div>
      <div className="insp-actions">
        <button onClick={() => act.duplicate(item.id)}><Icon name="copy" />Duplicate</button>
        <button className="danger" onClick={() => act.remove(item.id)}><Icon name="trash" />Delete</button>
      </div>
    </div>
  );
}
