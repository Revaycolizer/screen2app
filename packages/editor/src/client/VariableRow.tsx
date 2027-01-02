import { useState } from "react";
import { COLOR_NAME, colorUses, type ColorVar } from "../ops/colors.ts";
import type { Design } from "../ops/types.ts";
import { ColorField } from "./ColorField.tsx";
import { Icon } from "./Icon.tsx";
import type { Actions } from "./useEditor.ts";

/** one colour variable, edited in place: its name, the light colour, and a dark colour when it has one */
export function VariableRow({ name, v, design, act }: { name: string; v: ColorVar; design: Design; act: Actions }) {
  const [draft, setDraft] = useState(name);
  const [why, setWhy] = useState("");
  const uses = colorUses(design, name).length;
  const rename = () => { const r = act.renameColor(name, draft); if (typeof r === "string") { setWhy(r); setDraft(name); } else setWhy(""); };
  const drop = () => { const r = act.removeColor(name); setWhy(typeof r === "string" ? r : ""); };
  return (
    <li className="var">
      <div className="var-h">
        <input aria-label={`Name of ${name}`} value={draft} spellCheck={false} className={COLOR_NAME.test(draft) ? "var-name" : "var-name bad"} onChange={(e) => setDraft(e.target.value)} onBlur={rename} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
        {uses > 0 && <small title={`Used by ${uses} prop${uses > 1 ? "s" : ""}`}>{uses}</small>}
        <button className="ib" aria-label={`Delete ${name}`} title={uses ? `Used by ${uses} prop${uses > 1 ? "s" : ""}: change those first` : "Delete"} onClick={drop}><Icon name="trash" /></button>
      </div>
      <div className="var-v">
        <span><em>Light</em><ColorField label={`${name} light`} value={v.light} onChange={(light) => act.setColor(name, { ...v, light })} /></span>
        {v.dark !== undefined
          ? <span><em>Dark<button className="ib x" aria-label={`Remove the dark value of ${name}`} title="Use the light colour in dark mode too" onClick={() => act.setColor(name, { light: v.light })}><Icon name="minus" /></button></em><ColorField label={`${name} dark`} value={v.dark} onChange={(dark) => act.setColor(name, { ...v, dark })} /></span>
          : <span><em>Dark</em><button className="adddark" onClick={() => act.setColor(name, { ...v, dark: v.light })}>Add dark</button></span>}
      </div>
      {why && <p className="insp-note">{why}</p>}
    </li>
  );
}
