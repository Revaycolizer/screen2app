import { Icon } from "./Icon.tsx";

export type View = "layers" | "canvas" | "props";
type Props = { view: View; preview: boolean; onView: (v: View) => void; onPreview: () => void; onCommand: () => void };

/** the bar along the bottom of a narrow window: which pane to show, Preview, and the command bar (which holds everything else) */
export function CompactBar({ view, preview, onView, onPreview, onCommand }: Props) {
  const pane = (v: View, icon: "layers" | "frame" | "design", label: string) => (
    <button className={!preview && view === v ? "on" : ""} aria-pressed={!preview && view === v} onClick={() => { if (preview) onPreview(); onView(v); }}><Icon name={icon} size={18} /><span>{label}</span></button>
  );
  return (
    <nav className="compact-bar" aria-label="Panes">
      {pane("layers", "layers", "Layers")}
      {pane("canvas", "frame", "Canvas")}
      {pane("props", "design", "Properties")}
      <button className={preview ? "on" : ""} aria-pressed={preview} onClick={onPreview}><Icon name="phone" size={18} /><span>Preview</span></button>
      <button onClick={onCommand}><Icon name="command" size={18} /><span>Commands</span></button>
    </nav>
  );
}
