import { locate } from "../ops/find.ts";
import type { Design } from "../ops/types.ts";
import { coerce, fieldsFor, VARIANTS, type Field } from "./fields.ts";
import type { Actions } from "./useEditor.ts";

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => <label className="field"><span>{label}</span>{children}</label>;

function Input({ f, value, onChange }: { f: Field; value: unknown; onChange: (v: string | boolean) => void }) {
  if (f.type === "bool") return <input type="checkbox" checked={value === true} onChange={(e) => onChange(e.target.checked)} />;
  if (f.type === "select") return <select value={String(value ?? "filled")} onChange={(e) => onChange(e.target.value)}>{VARIANTS.map((v) => <option key={v}>{v}</option>)}</select>;
  return <input type={f.type === "number" ? "number" : "text"} value={value == null ? "" : String(value)} onChange={(e) => onChange(e.target.value)} />;
}

export function Inspector({ design, selected, act }: { design: Design; selected: string | null; act: Actions }) {
  const found = selected ? locate(design, selected) : null;
  if (!found) return <div className="inspector"><h2>Design</h2><p className="muted">Select something on the canvas to edit it.</p><p className="muted">{design.frames.length} screens, {design.groups.length} groups.</p></div>;
  const { item, group } = found;
  return (
    <div className="inspector">
      <h2>{item.kind}</h2>
      <p className="muted mono">{item.id}</p>
      <h3>Content</h3>
      {fieldsFor(item.kind).map((f) => <Row key={f.key} label={f.label}><Input f={f} value={item[f.key]} onChange={(v) => act.set(item.id, f.key, coerce(f, v))} /></Row>)}
      <h3>Position</h3>
      <div className="pair">
        <Row label="X"><input type="number" value={group.x} onChange={(e) => act.move(group.id, Number(e.target.value), group.y)} /></Row>
        <Row label="Y"><input type="number" value={group.y} onChange={(e) => act.move(group.id, group.x, Number(e.target.value))} /></Row>
      </div>
      {group.items.length > 1 && <p className="muted">Moves all {group.items.length} items of this group together.</p>}
      <div className="buttons">
        <button onClick={() => act.duplicate(item.id)}>Duplicate</button>
        <button className="danger" onClick={() => act.remove(item.id)}>Delete</button>
      </div>
    </div>
  );
}
