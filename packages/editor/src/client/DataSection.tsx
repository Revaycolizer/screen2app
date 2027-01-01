import { MAX_TABLES, tablesOf } from "../ops/data.ts";
import type { Design } from "../ops/types.ts";
import { ColumnRow } from "./ColumnRow.tsx";
import { Draft } from "./Draft.tsx";
import { Icon } from "./Icon.tsx";
import type { Actions } from "./useEditor.ts";

/** the tables the app keeps in a database: a card per table with its columns */
export function DataSection({ design, act }: { design: Design; act: Actions }) {
  const tables = tablesOf(design);
  return (
    <div className="insp-sec"><h3>Data</h3>
      <p className="insp-note">Tables of typed columns, written as a One schema with migrations (<code>one data</code>). Each table has an id of its own. Nothing on a screen reads them yet.</p>
      {tables.map((t, i) => (
        <div className="tbl" key={i}>
          <div className="entry body">
            <Draft label={`Table ${i + 1} name`} value={t.name} onCommit={(v) => act.renameTable(i, v)} />
            <button className="ib" aria-label={`Remove table ${t.name}`} onClick={() => act.removeTable(i)}><Icon name="trash" /></button>
          </div>
          <label><input type="checkbox" aria-label={`Table ${t.name} is public`} checked={!!t.public} onChange={(e) => act.setPublic(i, e.target.checked)} />Anyone may read it</label>
          {t.columns.map((col, c) => <ColumnRow key={c} t={i} c={c} col={col} act={act} />)}
          <button className="add-entry" onClick={() => act.addColumn(i)}><Icon name="plus" />Add a column</button>
        </div>
      ))}
      {tables.length < MAX_TABLES && <button className="add-entry" onClick={act.addTable}><Icon name="plus" />Add a table</button>}
    </div>
  );
}
