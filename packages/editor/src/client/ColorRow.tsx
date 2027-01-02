import { useState } from "react";
import { COLOR_NAME, colorUses, type ColorVar } from "../ops/colors.ts";
import type { Design } from "../ops/types.ts";
import { ColorField } from "./ColorField.tsx";
import { Icon } from "./Icon.tsx";
import type { Actions } from "./useEditor.ts";

/** one colour variable: its name, its light value, an optional dark value, and delete (refused while parts use it) */
export function ColorRow({ name, v, design, act }: { name: string; v: ColorVar; design: Design; act: Actions }) {
  const [draft, setDraft] = useState(name);
  const [why, setWhy] = useState("");
  const uses = colorUses(design, name).length;
  const rename = () => { const r = act.renameColor(name, draft); if (typeof r === "string") { setWhy(r); setDraft(name); } else setWhy(""); };
  const drop = () => { const r = act.removeColor(name); setWhy(typeof r === "string" ? r : ""); };
  return (
    <div>
      <div className="colorrow">
        <input aria-label={`Name of ${name}`} value={draft} spellCheck={false} className={COLOR_NAME.test(draft) ? "name" : "name bad"} onChange={(e) => setDraft(e.target.value)} onBlur={rename} onKeyDown={(e) => e.key === "Enter" && rename()} />
        <ColorField label={`${name} light`} value={v.light} onChange={(light) => act.setColor(name, { ...v, light })} />
        <label className="dark"><input type="checkbox" checked={v.dark !== undefined} onChange={(e) => act.setColor(name, e.target.checked ? { ...v, dark: v.light } : { light: v.light })} />Dark</label>
        <button className="ib" aria-label={`Delete ${name}`} title={uses ? `Used by ${uses} prop${uses > 1 ? "s" : ""}` : "Delete"} onClick={drop}><Icon name="trash" /></button>
      </div>
      {v.dark !== undefined && <div className="colorrow"><span className="muted">Dark value of {name}</span><ColorField label={`${name} dark`} value={v.dark} onChange={(dark) => act.setColor(name, { ...v, dark })} /></div>}
      {why && <p className="insp-note">{why}</p>}
    </div>
  );
}
