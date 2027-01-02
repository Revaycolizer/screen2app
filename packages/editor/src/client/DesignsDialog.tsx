import { useEffect, useState } from "react";
import { store } from "./store";
import type { Actions } from "./useEditor.ts";

/** the designs kept in the app's own folder: switch to one, start a new one, or open a file from elsewhere */
export function DesignsDialog({ file, act, onNew, onClose }: { file: string; act: Actions; onNew: () => void; onClose: () => void }) {
  const designs = store.designs!;
  const [names, setNames] = useState<string[]>([]);
  useEffect(() => void designs.list().then(setNames), [designs]);
  const go = (get: () => Promise<import("./store").Loaded | null>) => void act.openDesign(get).then(onClose);
  return (
    <div className="scrim" onClick={onClose}>
      <div className="dialog" role="dialog" aria-label="Projects" onClick={(e) => e.stopPropagation()}>
        <h2>Projects</h2>
        <div className="picklist">
          {names.map((n) => <button key={n} className={n === file ? "row on" : "row"} onClick={() => (n === file ? onClose() : go(() => designs.open(n)))}>{n}</button>)}
        </div>
        <div className="buttons">
          {designs.pick && <button onClick={() => go(() => designs.pick!())}>Open a file...</button>}
          <button className="primary" onClick={onNew}>New project...</button>
          <button onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
