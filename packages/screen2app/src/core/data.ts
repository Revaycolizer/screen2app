// The design's data: tables of typed columns, kept in a database with migrations. Neutral data: no target code here.
// Every table has a text `id` key of its own, so a design never names one.
export const COLUMN_TYPES = ["text", "whole", "number", "yesno", "date"] as const;
export type ColumnType = (typeof COLUMN_TYPES)[number];
export type Column = { name: string; type: ColumnType; optional?: true; unique?: true; default?: string | number | boolean };
export type Table = { name: string; public?: true; columns: Column[] };
export type DataBlock = { tables: Table[] };

export const MAX_TABLES = 30;
export const MAX_COLUMNS = 40;
export const NAME = /^[a-z][a-z0-9_]{0,39}$/;
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const DEFAULT_OF: Record<ColumnType, string | null> = { text: "string", whole: "number", number: "number", yesno: "boolean", date: null };

const nameProblem = (at: string, v: unknown) => (typeof v === "string" && NAME.test(v) ? null : `${at}: must be lower-case letters, digits and _, starting with a letter (at most 40)`);

function columnProblems(at: string, c: unknown, seen: Set<string>): string[] {
  if (!isObj(c)) return [`${at}: must be an object`];
  const out: string[] = [];
  const bad = nameProblem(`${at}.name`, c.name);
  if (bad) out.push(bad);
  else if (c.name === "id") out.push(`${at}.name: "id" is the table's own key`);
  else if (seen.has(c.name as string)) out.push(`${at}.name: "${String(c.name)}" is used twice`);
  else seen.add(c.name as string);
  if (!COLUMN_TYPES.includes(c.type as ColumnType)) return [...out, `${at}.type: must be one of ${COLUMN_TYPES.join(", ")}`];
  if (c.default !== undefined) {
    if (DEFAULT_OF[c.type as ColumnType] === null) out.push(`${at}.default: a date has no default`);
    else if (typeof c.default !== DEFAULT_OF[c.type as ColumnType]) out.push(`${at}.default: must be a ${DEFAULT_OF[c.type as ColumnType]} for a ${String(c.type)} column`);
    else if (c.optional) out.push(`${at}.default: an optional column has none`);
  }
  return out;
}

/** problems with the `data` block */
export function dataProblems(raw: unknown): string[] {
  if (raw === undefined) return [];
  if (!isObj(raw) || !Array.isArray(raw.tables)) return ["data: needs a list of tables"];
  if (raw.tables.length > MAX_TABLES) return [`data.tables: at most ${MAX_TABLES}`];
  const out: string[] = [], names = new Set<string>();
  raw.tables.forEach((t, i) => {
    const at = `data.tables[${i}]`;
    if (!isObj(t)) return void out.push(`${at}: must be an object`);
    const bad = nameProblem(`${at}.name`, t.name);
    if (bad) out.push(bad); else if (names.has(t.name as string)) out.push(`${at}.name: "${String(t.name)}" is used twice`); else names.add(t.name as string);
    if (!Array.isArray(t.columns) || t.columns.length === 0 || t.columns.length > MAX_COLUMNS) return void out.push(`${at}.columns: a list of 1 to ${MAX_COLUMNS}`);
    const seen = new Set<string>();
    t.columns.forEach((c, k) => out.push(...columnProblems(`${at}.columns[${k}]`, c, seen)));
  });
  return out;
}

/** the block as the model holds it; `null` when the design has none */
export function dataOf(raw: unknown): DataBlock | null {
  if (!isObj(raw) || !Array.isArray(raw.tables)) return null;
  return { tables: raw.tables.filter(isObj).map((t) => ({ name: String(t.name), ...(t.public ? { public: true as const } : {}), columns: (Array.isArray(t.columns) ? t.columns : []).filter(isObj).map((c) => ({ name: String(c.name), type: c.type as ColumnType, ...(c.optional ? { optional: true as const } : {}), ...(c.unique ? { unique: true as const } : {}), ...(c.default !== undefined ? { default: c.default as string | number | boolean } : {}) })) })) };
}
