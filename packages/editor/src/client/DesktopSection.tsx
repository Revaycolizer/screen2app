import { useState } from "react";
import { defaultSize, desktopOf } from "../ops/desktop.ts";
import { screenFrames } from "../ops/layouts.ts";
import type { Design } from "../ops/types.ts";
import { Prop } from "./Controls.tsx";
import { Icon } from "./Icon.tsx";
import type { Actions } from "./useEditor.ts";

/** a text box that keeps what is typed until you leave it or press Enter; the edit is refused (and the box goes back) when it is not valid yet */
function Draft({ value, label, onCommit, ...rest }: { value: string; label: string; onCommit: (v: string) => void; placeholder?: string; type?: string; className?: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  const done = () => { if (draft !== null && draft !== value) onCommit(draft); setDraft(null); };
  return <input aria-label={label} {...rest} value={draft ?? value} onChange={(e) => setDraft(e.target.value)} onBlur={done} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") setDraft(null); }} />;
}

/** what the window of a native build (Linux) opens as, and the menu commands with their shortcuts; `Mod` is Control on Linux */
export function DesktopSection({ design, act }: { design: Design; act: Actions }) {
  const b = desktopOf(design);
  const [dw, dh] = defaultSize(design);
  const [w, h] = b.size ?? [dw, dh];
  const screens = screenFrames(design);
  const size = (i: 0 | 1) => (v: string) => act.setWindow({ size: i === 0 ? [Number(v), h] : [w, Number(v)] });
  return (
    <div className="insp-sec"><h3>Desktop window</h3>
      <Prop label="Title"><Draft label="Window title" value={b.title ?? ""} placeholder={String(design.title ?? "")} onCommit={(v) => act.setWindow({ title: v })} /></Prop>
      <div className="pair">
        <Prop label="Width"><Draft label="Window width" type="number" value={String(w)} onCommit={size(0)} /></Prop>
        <Prop label="Height"><Draft label="Window height" type="number" value={String(h)} onCommit={size(1)} /></Prop>
      </div>
      {b.size && <button className="wide" onClick={() => act.setWindow({ size: null })}>Use the default size ({dw} × {dh})</button>}
      <p className="insp-note">Where the app runs as a Linux window. Commands are entries of a menu bar under the title, and their shortcuts work in the window.</p>
      {b.commands.length > 0 && <Prop label="Menu name"><Draft label="Menu name" value={b.menu ?? ""} placeholder="Go" onCommit={(v) => act.setWindow({ menu: v })} /></Prop>}
      {b.commands.map((c, i) => (
        <div className="entry body" key={i}>
          <Draft label={`Command ${i + 1} label`} value={c.label} onCommit={(v) => act.setCommand(i, { label: v })} />
          <Draft label={`Command ${i + 1} shortcut`} className="entry-icon" value={c.shortcut} onCommit={(v) => act.setCommand(i, { shortcut: v })} />
          <button className="ib" aria-label={`Remove ${c.label}`} onClick={() => act.removeCommand(i)}><Icon name="trash" /></button>
          <select aria-label={`Command ${i + 1} goes to`} value={c.to} onChange={(e) => act.setCommand(i, { to: e.target.value })}>
            {screens.map((s) => <option key={s.id} value={s.id}>{s.name || s.id}</option>)}<option value="back">Back</option>
          </select>
        </div>
      ))}
      <button className="add-entry" onClick={act.addCommand}><Icon name="plus" />Add a command</button>
    </div>
  );
}
