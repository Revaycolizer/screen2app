import type { ReactNode } from "react";
import { Icon } from "./Icon.tsx";
import { store } from "./store";
import type { Actions } from "./useEditor.ts";

export type Mode = "design" | "preview";

type Props = { center?: ReactNode; file: string; dirty: boolean; note: string; undo: boolean; redo: boolean; zoom: number; problems: number; mode: Mode; act: Actions; onMode: (m: Mode) => void; onExport: () => void; onDesigns: () => void; onCommand: () => void; onProblems: () => void };

export function TopBar({ center, file, dirty, note, undo, redo, zoom, problems, mode, act, onMode, onExport, onDesigns, onCommand, onProblems }: Props) {
  const failed = note === "Save failed";
  return (
    <header className="top">
      <div className="crumb">
        <span className="mark">S</span><span className="brand">screen2app</span><span className="brand">/</span>{store.designs ? <button className="crumb-file" onClick={onDesigns} title="Your designs: switch, start a new one or open a file"><b>{file}</b></button> : <b>{file}</b>}
        <span className={failed ? "state bad" : "state"}><i className={dirty ? "dot unsaved" : failed ? "dot bad" : "dot"} />{dirty ? "Unsaved changes" : note || "Saved"}</span>
      </div>
      <nav className="modes" aria-label="Mode">
        <button className={mode === "design" ? "on" : ""} aria-pressed={mode === "design"} onClick={() => onMode("design")}>Design</button>
        <button className={mode === "preview" ? "on" : ""} aria-pressed={mode === "preview"} onClick={() => onMode("preview")} title="Hide the panels and see the screens as the app draws them (Esc to leave)">Preview</button>
      </nav>
      {mode === "design" && center}
      <span className="grow" />
      <button className="cmdbtn" onClick={onCommand} title="Command bar (Ctrl K)"><Icon name="command" />Commands<kbd>Ctrl K</kbd></button>
      <button className="ib" onClick={act.undo} disabled={!undo} title="Undo (Ctrl+Z)" aria-label="Undo"><Icon name="undo" /></button>
      <button className="ib" onClick={act.redo} disabled={!redo} title="Redo (Ctrl+Shift+Z)" aria-label="Redo"><Icon name="redo" /></button>
      {mode === "design" && (
        <>
          <span className="sep" />
          <span className="zoom">
            <button className="ib" onClick={() => act.zoom(zoom - 0.1)} aria-label="Zoom out" title="Zoom out (Ctrl+-)"><Icon name="minus" /></button>
            <span>{Math.round(zoom * 100)}%</span>
            <button className="ib" onClick={() => act.zoom(zoom + 0.1)} aria-label="Zoom in" title="Zoom in (Ctrl+=)"><Icon name="plus" /></button>
          </span>
        </>
      )}
      <button className={problems ? "state bad" : "state"} onClick={onProblems}><i className={problems ? "dot bad" : "dot"} />{problems ? `${problems} problem${problems > 1 ? "s" : ""}` : "No problems"}</button>
      <button onClick={act.save} disabled={!dirty} title="Save (Ctrl+S)"><Icon name="save" />Save</button>
      <button className="primary" onClick={onExport} disabled={problems > 0} title={problems ? "Fix the problems first" : "Export the One app"}><Icon name="export" />Export</button>
    </header>
  );
}
