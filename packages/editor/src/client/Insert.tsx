import { useEffect, useMemo, useRef, useState } from "react";
import { entries } from "./catalog.ts";
import { Icon } from "./Icon.tsx";
import { words } from "./kinds.ts";

/** a menu over the canvas: type to narrow, arrows to move, Enter to insert, Esc to close */
export function Insert({ onPick, onClose }: { onPick: (kind: string) => void; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);
  const list = useMemo(() => entries(q), [q]);
  const active = useRef<HTMLButtonElement>(null);
  useEffect(() => { setAt(0); }, [q]);
  useEffect(() => { active.current?.scrollIntoView({ block: "nearest" }); }, [at]);
  const key = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") return e.preventDefault(), onClose();
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      return setAt((at + (e.key === "ArrowDown" ? 1 : list.length - 1)) % Math.max(list.length, 1));
    }
    if (e.key === "Enter" && list[at]) return e.preventDefault(), onPick(list[at].kind);
  };
  return (
    <>
      <div className="pop-scrim" onClick={onClose} />
      <div className="pop" role="dialog" aria-label="Insert a part" onKeyDown={key}>
        <label className="pop-search"><Icon name="search" /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search parts" aria-label="Search parts" /></label>
        <div className="pop-list">
          {list.map((e, i) => (
            <div key={e.kind}>
              {(i === 0 || list[i - 1].group !== e.group) && <div className="pop-group">{e.group}</div>}
              <button ref={i === at ? active : undefined} className={i === at ? "it f" : "it"} onMouseEnter={() => setAt(i)} onClick={() => onPick(e.kind)}>
                <span className="ti"><Icon kind={e.kind} /></span>
                <span><b>{words(e.kind).replace(/^./, (c) => c.toUpperCase())}</b>{e.hint && <small>{e.hint}</small>}</span>
                {i === at && <kbd>↵</kbd>}
              </button>
            </div>
          ))}
          {!list.length && <p className="pop-none">Nothing matches “{q}”.</p>}
        </div>
        <div className="pop-foot"><span><kbd>↑↓</kbd> move</span><span><kbd>↵</kbd> insert</span><span><kbd>esc</kbd> close</span></div>
      </div>
    </>
  );
}
