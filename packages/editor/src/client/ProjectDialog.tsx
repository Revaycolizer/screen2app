import { useState } from "react";
import { cleanTitle, TITLE_MAX } from "../ops/project.ts";
import { store } from "./store";
import type { Actions } from "./useEditor.ts";

/** name a new project (a new design file of that name) or rename the open one */
export function ProjectDialog({ mode, title, act, onClose }: { mode: "new" | "rename"; title: string; act: Actions; onClose: () => void }) {
  const [name, setName] = useState(mode === "rename" ? title : "");
  const clean = cleanTitle(name);
  const go = () => {
    if (!clean) return;
    if (mode === "rename") { act.setTitle(clean); onClose(); } else void act.openDesign(() => store.designs!.create(clean)).then(onClose);
  };
  return (
    <div className="scrim" onClick={onClose}>
      <div className="dialog" role="dialog" aria-label={mode === "new" ? "New project" : "Rename project"} onClick={(e) => e.stopPropagation()}>
        <h2>{mode === "new" ? "New project" : "Rename project"}</h2>
        <label className="field"><span>Project name</span><input autoFocus value={name} maxLength={TITLE_MAX} placeholder="My shop" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && go()} /></label>
        <p className="muted">{mode === "new" ? "Starts a design with one empty screen. The window shows this name as its title." : "The name shown in the window title and used for the export."}</p>
        <div className="buttons"><button onClick={onClose}>Cancel</button><button className="primary" disabled={!clean} onClick={go}>{mode === "new" ? "Create project" : "Rename"}</button></div>
      </div>
    </div>
  );
}
