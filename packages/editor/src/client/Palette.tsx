import { useMemo, useState } from "react";
import { filterCommands, type Command } from "./commands.ts";
import { Icon } from "./Icon.tsx";
import { useNav } from "./useNav.ts";

/** the command bar (Ctrl+K): type what you want to do, Enter runs it */
export function Palette({ list, onClose }: { list: Command[]; onClose: () => void }) {
  const [q, setQ] = useState("");
  const items = useMemo(() => filterCommands(list, q), [list, q]);
  const run = (k: Command) => { onClose(); k.run(); };
  const { at, setAt, active, onKeyDown } = useNav(items.length, (i) => run(items[i]), onClose, q);
  return (
    <>
      <div className="cmd-scrim" onClick={onClose} />
      <div className="pop cmd" role="dialog" aria-label="Command bar" onKeyDown={onKeyDown}>
        <label className="pop-search"><Icon name="command" /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type a command: new screen, dark, fit, export…" aria-label="Command" /></label>
        <div className="pop-list">
          {items.map((k, i) => (
            <div key={k.id}>
              {(i === 0 || items[i - 1].group !== k.group) && <div className="pop-group">{k.group}</div>}
              <button ref={i === at ? active : undefined} className={i === at ? "it f" : "it"} onMouseEnter={() => setAt(i)} onClick={() => run(k)}>
                <span className="ti"><Icon name={k.icon} /></span>
                <span><b>{k.title}</b></span>
                {k.keys ? <kbd>{k.keys}</kbd> : i === at && <kbd>↵</kbd>}
              </button>
            </div>
          ))}
          {!items.length && <p className="pop-none">No command matches “{q}”.</p>}
        </div>
        <div className="pop-foot"><span><kbd>↑↓</kbd> move</span><span><kbd>↵</kbd> run</span><span><kbd>esc</kbd> close</span></div>
      </div>
    </>
  );
}
