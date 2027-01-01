// The design's tables as a `one/data` schema (db/schema.ts). `one data generate` turns it into SQL migrations in db/migrations.
import type { Column, ColumnType, Table } from "../../core/data.ts";
import type { Model } from "../../core/model.ts";
import { header, lit } from "./jsx.ts";

export const SCHEMA_FILE = "db/schema.ts";
export const MIGRATIONS_DIR = "db/migrations";
const BUILDER: Record<ColumnType, string> = { text: "string", whole: "integer", number: "number", yesno: "boolean", date: "timestamp" };
/** the exported name: the table's own name (only a-z, 0-9 and _, so it is a valid identifier and two tables never share one) */
const ident = (s: string) => s;

const column = (c: Column) => `    ${c.name}: ${BUILDER[c.type]}()${c.optional ? ".optional()" : ""}${c.unique ? ".unique()" : ""}${c.default !== undefined ? `.default(${JSON.stringify(c.default)})` : ""},`;
const table = (t: Table) => [
  `export const ${ident(t.name)}Table = table(${lit(t.name)})`, `  .${t.public ? "public" : "private"}()`, "  .columns({", "    id: string(),", ...t.columns.map(column), "  })", "  .primaryKey('id')", "",
].join("\n");

export const hasData = (m: Model): boolean => (m.data?.tables.length ?? 0) > 0;

export const schemaSource = (m: Model): string => {
  const ts = m.data!.tables;
  const types = [...new Set(["string", ...ts.flatMap((t) => t.columns.map((c) => BUILDER[c.type]))])].sort();
  return [
    header("data: the design's tables", m.title),
    `import { createSchema, ${types.join(", ")}, table } from 'one/data';`, "",
    ...ts.map(table),
    `export const schema = createSchema({ tables: [${ts.map((t) => `${ident(t.name)}Table`).join(", ")}], relationships: [] });`,
  ].join("\n");
};
