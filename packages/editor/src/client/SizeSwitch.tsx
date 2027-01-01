import { useState } from "react";
import type { Size } from "../../../screen2app/src/core/flow-model.ts";
import type { Model } from "../../../screen2app/src/core/model.ts";
import { current, designChoices } from "./preview.ts";
import type { Actions } from "./useEditor.ts";

type Props = { model: Model; screen: string | null; size: Size; layout: "phone" | "large"; act: Actions; onConvert: () => void };

/** the window size the canvas draws and edits the current screen at; a phone-only screen offers to become responsive */
export function SizeSwitch({ model, screen, size, layout, act, onConvert }: Props) {
  const [ask, setAsk] = useState<Size | null>(null);
  const s = model.screens.find((x) => x.id === screen);
  if (!s) return null;
  const now = current(s, size, layout);
  const go = (id: string, locked?: boolean) => {
    if (locked) return setAsk(id as Size);
    setAsk(null);
    if (id === "large") act.screen(s.id, "large");
    else { act.screen(s.id, "phone"); act.size(id as Size); }
  };
  return (
    <div className="sizeswitch" role="group" aria-label="Size to design at">
      {designChoices(s).map((c) => (
        <button key={c.id} className={c.id === now ? "on" : c.locked ? "locked" : ""} aria-pressed={c.id === now} title={c.hint} onClick={() => go(c.id, c.locked)}>{c.label}</button>
      ))}
      {ask && (
        <div className="ss-pop" role="dialog" aria-label="Make responsive">
          <p>{s.name} is a phone layout. Make it responsive to design it for {ask === "tablet" ? "tablets" : "desktops"}: one layout of rows and columns that changes with the window. Every part is kept, and Undo reverts it.</p>
          <div><button onClick={() => setAsk(null)}>Not now</button><button className="primary" onClick={() => { const z = ask; setAsk(null); onConvert(); act.size(z); }}>Make responsive</button></div>
        </div>
      )}
    </div>
  );
}
