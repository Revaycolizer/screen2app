import { Icon } from "./Icon.tsx";
import type { Tool } from "./commands.ts";

type Props = { tool: Tool; hasSelection: boolean; onTool: (t: Tool) => void; onInsert: () => void; onScreen: () => void; onAsk: () => void; onDuplicate: () => void; onRemove: () => void; onFit: () => void };

/** the floating bar at the bottom of the canvas: tools, then what to add, then the selection, then fit */
export function Tools({ tool, hasSelection, onTool, onInsert, onScreen, onAsk, onDuplicate, onRemove, onFit }: Props) {
  return (
    <div className="tools" role="toolbar" aria-label="Canvas tools">
      <button className={tool === "select" ? "ib on" : "ib"} aria-pressed={tool === "select"} onClick={() => onTool("select")} title="Select (V)" aria-label="Select"><Icon name="cursor" size={18} /></button>
      <button className={tool === "hand" ? "ib on" : "ib"} aria-pressed={tool === "hand"} onClick={() => onTool("hand")} title="Hand: drag to move around (H, or hold Space)" aria-label="Hand"><Icon name="hand" size={18} /></button>
      <span className="sep" />
      <button className="ib go" onClick={onInsert} title="Insert a part (I)"><Icon name="plus" />Insert</button>
      <button className="ib wide" onClick={onScreen} title="Add a screen"><Icon name="phone" size={18} />Screen</button>
      <button className="ib wide" onClick={onAsk} title="Tell the AI what to change"><Icon name="sparkle" size={18} />Ask AI</button>
      <span className="sep" />
      <button className="ib" onClick={onDuplicate} disabled={!hasSelection} title="Duplicate (Ctrl+D)" aria-label="Duplicate"><Icon name="copy" size={18} /></button>
      <button className="ib" onClick={onRemove} disabled={!hasSelection} title="Delete (Delete)" aria-label="Delete"><Icon name="trash" size={18} /></button>
      <span className="sep" />
      <button className="ib" onClick={onFit} title="Fit every screen in the window" aria-label="Fit to window"><Icon name="fit" size={18} /></button>
    </div>
  );
}
