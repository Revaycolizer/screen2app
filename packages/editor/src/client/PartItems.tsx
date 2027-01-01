import { entriesOf, LISTED } from "../ops/items.ts";
import type { Item } from "../ops/types.ts";
import { Icon } from "./Icon.tsx";
import type { Actions } from "./useEditor.ts";

/** the part's own list: rename, change the icon, remove or add an entry */
export function PartItems({ item, act }: { item: Item; act: Actions }) {
  const kind = LISTED[item.kind];
  if (!kind) return null;
  const list = entriesOf(item);
  return (
    <div className="insp-sec"><h3>{kind.noun}</h3>
      {list.map((e, i) => (
        <div className={kind.body ? "entry body" : "entry"} key={i}>
          <input aria-label={`${kind.noun} ${i + 1} label`} value={e.label} onChange={(ev) => act.renameEntry(item.id, i, { label: ev.target.value })} />
          {kind.icons && <input className="entry-icon" aria-label={`${kind.noun} ${i + 1} icon`} placeholder="icon" value={e.icon ?? ""} onChange={(ev) => act.renameEntry(item.id, i, { icon: ev.target.value || null })} />}
          <button className="ib" aria-label={`Remove ${e.label || "entry"}`} disabled={list.length <= kind.min} onClick={() => act.removeEntry(item.id, i)}><Icon name="trash" /></button>
          {kind.body && <textarea className="entry-text" aria-label={`${kind.noun} ${i + 1} text`} rows={2} value={e.text ?? ""} onChange={(ev) => act.renameEntry(item.id, i, { text: ev.target.value })} />}
        </div>
      ))}
      <button className="add-entry" onClick={() => act.addEntry(item.id)}><Icon name="plus" />Add</button>
    </div>
  );
}
