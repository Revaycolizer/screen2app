import type { Actions } from "./useEditor.ts";

type Props = { file: string; dirty: boolean; note: string; undo: boolean; redo: boolean; zoom: number; problems: number; act: Actions; onExport: () => void; onProblems: () => void };

export function TopBar({ file, dirty, note, undo, redo, zoom, problems, act, onExport, onProblems }: Props) {
  return (
    <header className="top">
      <strong className="brand">screen2app</strong>
      <span className="file">{file}<i className={dirty ? "dot unsaved" : "dot"} title={dirty ? "Unsaved changes" : "Saved"} />{note && <small>{note}</small>}</span>
      <span className="grow" />
      <button onClick={act.undo} disabled={!undo} title="Undo (Ctrl+Z)">Undo</button>
      <button onClick={act.redo} disabled={!redo} title="Redo (Ctrl+Shift+Z)">Redo</button>
      <span className="zoom"><button onClick={() => act.zoom(zoom - 0.1)} aria-label="Zoom out">-</button><span>{Math.round(zoom * 100)}%</span><button onClick={() => act.zoom(zoom + 0.1)} aria-label="Zoom in">+</button></span>
      <button className={problems ? "pill bad" : "pill ok"} onClick={onProblems}>{problems ? `${problems} problem${problems > 1 ? "s" : ""}` : "No problems"}</button>
      <button onClick={act.save} disabled={!dirty} title="Save (Ctrl+S)">Save</button>
      <button className="primary" onClick={onExport} disabled={problems > 0} title={problems ? "Fix the problems first" : "Export the One app"}>Export</button>
    </header>
  );
}
