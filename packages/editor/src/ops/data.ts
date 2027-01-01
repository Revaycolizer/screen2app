// The design's data: tables of typed columns. Every edit is checked by the same rules the generator uses, and refused with the reason.
import { COLUMN_TYPES, dataProblems, MAX_COLUMNS, MAX_TABLES, type Column, type ColumnType, type Table } from "../../../screen2app/src/core/data.ts";
import { clone } from "./find.ts";
import type { Design } from "./types.ts";

export { COLUMN_TYPES, MAX_COLUMNS, MAX_TABLES };
export type { Column, ColumnType, Table };
export type ColumnPatch = Partial<Omit<Column, "default" | "optional" | "unique">> & { optional?: boolean; unique?: boolean; default?: string | number | boolean | null };

/** plain words for the column types, for the editor */
export const TYPE_WORDS: Record<ColumnType, string> = { text: "Text", whole: "Whole number", number: "Number", yesno: "Yes / no", date: "Date" };

export const tablesOf = (d: Design): Table[] => ((d.data as { tables?: Table[] } | undefined)?.tables ?? []);

/** a problem as the checker words it, in a designer's words: `data.tables[0].columns[1].name: ...` reads `table 1, column 2, name: ...` */
const plain = (m: string) => m.replace(/^data\.?/, "").replace(/tables\[(\d+)\]/g, (_, i) => `table ${+i + 1}`).replace(/\.?columns\[(\d+)\]/g, (_, i) => `, column ${+i + 1}`).replace(/^(table \d+(?:, column \d+)?)\./, "$1, ");

function write(d: Design, f: (t: Table[]) => Table[]): Design {
  const next = clone(d);
  const tables = f(clone(tablesOf(d)));
  const bad = dataProblems({ tables });
  if (bad.length) throw new Error(plain(bad[0]));
  if (tables.length === 0) delete next.data; else next.data = { tables };
  return next;
}

const free = (taken: string[], stem: string) => { let n = 1; while (taken.includes(`${stem}_${n}`)) n++; return `${stem}_${n}`; };

/** a new table with one text column, named so that it is free */
export const addTable = (d: Design): Design => write(d, (ts) => [...ts, { name: free(ts.map((t) => t.name), "table"), columns: [{ name: "name", type: "text" }] }]);
export const removeTable = (d: Design, i: number): Design => write(d, (ts) => ts.filter((_, k) => k !== i));
export const renameTable = (d: Design, i: number, name: string): Design => write(d, (ts) => ts.map((t, k) => (k === i ? { ...t, name } : t)));
export const setPublic = (d: Design, i: number, on: boolean): Design => write(d, (ts) => ts.map((t, k) => { if (k !== i) return t; const { public: _, ...rest } = t; return on ? { ...rest, public: true as const } : rest; }));

export const addColumn = (d: Design, i: number): Design => write(d, (ts) => ts.map((t, k) => (k === i ? { ...t, columns: [...t.columns, { name: free(t.columns.map((c) => c.name), "column"), type: "text" as const }] } : t)));
export const removeColumn = (d: Design, i: number, c: number): Design => write(d, (ts) => ts.map((t, k) => (k === i ? { ...t, columns: t.columns.filter((_, j) => j !== c) } : t)));

/** change one column; a default that no longer fits (another type, or now optional) is dropped, and `default: null` clears it */
export function setColumn(d: Design, i: number, c: number, p: ColumnPatch): Design {
  return write(d, (ts) => ts.map((t, k) => (k !== i ? t : { ...t, columns: t.columns.map((col, j) => {
    if (j !== c) return col;
    const { default: def, ...patch } = p;
    const next: Record<string, unknown> = { ...col, ...patch };
    for (const f of ["optional", "unique"] as const) if (next[f] === false) delete next[f];
    if (def === null || patch.type || patch.optional) delete next.default;
    if (def !== undefined && def !== null) next.default = def;
    return next as Column;
  }) })));
}
