import { useEffect, useState } from "react";
import { store } from "./store";
import type { Actions } from "./useEditor.ts";

/** the designs kept in the app's own folder: switch to one, start a new one, or open a file from elsewhere */
export function DesignsDialog({ file, act, onClose }: { file: string; act: Actions; onClose: () => void }) {
  const designs = store.designs!;
  const [names, setNames] = useState<string[]>([]);
  useEffect(() => void designs.list().then(setNames), [designs]);
  const go = (get: () => Promise<import("./store").Loaded | null>) => void act.openDesign(get).then(onClose);
  return (
    <div className="scrim" onClick={onClose}>
      <div className="dialog" role="dialog" aria-label="Designs" onClick={(e) => e.stopPropagation()}>
        <h2>Designs</h2>
        <div className="picklist">
          {names.map((n) => <button key={n} className={n === file ? "row on" : "row"} onClick={() => (n === file ? onClose() : go(() => designs.open(n)))}>{n}</button>)}
        </div>
        <div className="buttons">
          <button onClick={() => go(() => designs.pick())}>Open a file...</button>
          <button className="primary" onClick={() => go(() => designs.create())}>New design</button>
          <button onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
