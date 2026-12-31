import { Icon } from "./Icon.tsx";

type Props = { hasSelection: boolean; onInsert: () => void; onDuplicate: () => void; onRemove: () => void; onFit: () => void };

/** the floating bar at the bottom of the canvas: insert, then what you can do with the selection, then fit */
export function Tools({ hasSelection, onInsert, onDuplicate, onRemove, onFit }: Props) {
  return (
    <div className="tools" role="toolbar" aria-label="Canvas tools">
      <button className="ib go" onClick={onInsert} title="Insert a part (I)"><Icon name="plus" />Insert</button>
      <span className="sep" />
      <button className="ib" onClick={onDuplicate} disabled={!hasSelection} title="Duplicate (Ctrl+D)" aria-label="Duplicate"><Icon name="copy" size={18} /></button>
      <button className="ib" onClick={onRemove} disabled={!hasSelection} title="Delete (Delete)" aria-label="Delete"><Icon name="trash" size={18} /></button>
      <span className="sep" />
      <button className="ib" onClick={onFit} title="Fit every screen in the window" aria-label="Fit to window"><Icon name="fit" size={18} /></button>
    </div>
  );
}
