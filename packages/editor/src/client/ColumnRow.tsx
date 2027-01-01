import { COLUMN_TYPES, TYPE_WORDS, type Column, type ColumnType } from "../ops/data.ts";
import { Draft } from "./Draft.tsx";
import { Icon } from "./Icon.tsx";
import type { Actions } from "./useEditor.ts";

/** one column of a table: its name and type, whether it may be empty or must be unique, and the value a new row starts with */
export function ColumnRow({ t, c, col, act }: { t: number; c: number; col: Column; act: Actions }) {
  const at = `Column ${col.name}`;
  const set = (p: Parameters<Actions["setColumn"]>[2]) => act.setColumn(t, c, p);
  return (
    <div className="col-row">
      <Draft label={`${at} name`} value={col.name} onCommit={(v) => set({ name: v })} />
      <select aria-label={`${at} type`} value={col.type} onChange={(e) => set({ type: e.target.value as ColumnType })}>
        {COLUMN_TYPES.map((k) => <option key={k} value={k}>{TYPE_WORDS[k]}</option>)}
      </select>
      <button className="ib" aria-label={`Remove column ${col.name}`} onClick={() => act.removeColumn(t, c)}><Icon name="trash" /></button>
      <label><input type="checkbox" aria-label={`${at} may be empty`} checked={!!col.optional} onChange={(e) => set({ optional: e.target.checked })} />May be empty</label>
      <label><input type="checkbox" aria-label={`${at} is unique`} checked={!!col.unique} onChange={(e) => set({ unique: e.target.checked })} />Unique</label>
      {!col.optional && col.type === "yesno" && <label><input type="checkbox" aria-label={`${at} starts as yes`} checked={col.default === true} onChange={(e) => set({ default: e.target.checked ? true : null })} />Starts as yes</label>}
      {!col.optional && (col.type === "text" || col.type === "whole" || col.type === "number") && (
        <Draft label={`${at} starting value`} placeholder="Starting value" type={col.type === "text" ? "text" : "number"} value={col.default === undefined ? "" : String(col.default)}
          onCommit={(v) => set({ default: v === "" ? null : col.type === "text" ? v : Number(v) })} />
      )}
    </div>
  );
}
