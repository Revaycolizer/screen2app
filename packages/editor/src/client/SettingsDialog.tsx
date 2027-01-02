import { useState } from "react";
import { colorList, freeName } from "../ops/colors.ts";
import { cleanTitle, TITLE_MAX } from "../ops/project.ts";
import type { Design } from "../ops/types.ts";
import { ColorRow } from "./ColorRow.tsx";
import type { Actions } from "./useEditor.ts";

/** settings of the whole project: its name, and the colour variables any component can use */
export function SettingsDialog({ design, act, onClose }: { design: Design; act: Actions; onClose: () => void }) {
  const [name, setName] = useState(String(design.title ?? ""));
  const colors = colorList(design);
  const put = () => { const t = cleanTitle(name); if (t && t !== design.title) act.setTitle(t); else setName(String(design.title ?? "")); };
  return (
    <div className="scrim" onClick={onClose}>
      <div className="dialog settings-dialog" role="dialog" aria-label="Project settings" onClick={(e) => e.stopPropagation()}>
        <h2>Project settings</h2>
        <label className="field"><span>Project name</span><input value={name} maxLength={TITLE_MAX} onChange={(e) => setName(e.target.value)} onBlur={put} onKeyDown={(e) => e.key === "Enter" && put()} /></label>
        <h3 className="field">Color variables</h3>
        <p className="muted">Name a colour once and use it in any component: a component's colour prop can pick it, and its own styles can write var(--color-name). A dark value is used when the app is in dark mode.</p>
        <div className="list">
          {colors.length === 0 && <p className="muted">No variables yet.</p>}
          {colors.map(([n, v]) => <ColorRow key={n} name={n} v={v} design={design} act={act} />)}
        </div>
        <div className="buttons"><button onClick={() => act.setColor(freeName(design), { light: "#116a5e" })}>Add a color</button><button className="primary" onClick={onClose}>Done</button></div>
      </div>
    </div>
  );
}
