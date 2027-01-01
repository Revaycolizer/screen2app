// The design's data: tables of typed columns become a one/data schema.
import { test } from "node:test";
import assert from "node:assert/strict";
import { generate } from "../packages/screen2app/src/index.ts";
import { dataProblems } from "../packages/screen2app/src/core/data.ts";
import { validateDesign } from "../packages/screen2app/src/core/validate.ts";
import { items, pantry, withData } from "./helpers/data.ts";

const schema = (d: unknown) => generate(d as never, { target: "one", pageSize: 2 }).files;

test("a design with no tables gets no database files, and its config and ignore list are as before", () => {
  const f = schema(pantry());
  assert.ok(!f.has("db/schema.ts"));
  assert.ok(!/data:/.test(f.get("one.config.ts")!) && !/database/.test(f.get(".gitignore")!));
});

test("tables become a one/data schema: a text id of its own, each column's type, and what it may be", () => {
  const s = schema(withData()).get("db/schema.ts")!;
  assert.match(s, /import \{ createSchema, boolean, integer, number, string, timestamp, table \} from 'one\/data';/);
  assert.match(s, /export const itemTable = table\("item"\)\n  \.private\(\)\n  \.columns\(\{\n    id: string\(\),/);
  assert.match(s, /storage: string\(\)\.default\("pantry"\),/);
  assert.match(s, /quantity: integer\(\)\.default\(1\),/);
  assert.match(s, /best_before: timestamp\(\)\.optional\(\),/);
  assert.match(s, /opened: boolean\(\)\.default\(false\),/);
  assert.match(s, /barcode: string\(\)\.optional\(\)\.unique\(\),/);
  assert.match(s, /\.primaryKey\('id'\)/);
  assert.match(s, /createSchema\(\{ tables: \[itemTable\], relationships: \[\] \}\)/);
});

test("the config says where the schema and migrations are, and the database file is not committed", () => {
  const f = schema(withData());
  assert.match(f.get("one.config.ts")!, /data: \{ schema: 'db\/schema\.ts', migrations: 'db\/migrations' \}/);
  assert.match(f.get(".gitignore")!, /\/db\/database\.sqlite\*/);
});

test("a table is public when the design says so, and one named like a builder does not clash", () => {
  const s = schema(withData([{ name: "string", public: true, columns: [{ name: "label", type: "text" }] }])).get("db/schema.ts")!;
  assert.match(s, /export const stringTable = table\("string"\)\n  \.public\(\)/);
});

test("two tables whose names differ only by an underscore get different exports", () => {
  const s = schema(withData([{ name: "a_1", columns: [{ name: "x", type: "text" }] }, { name: "a1", columns: [{ name: "x", type: "text" }] }])).get("db/schema.ts")!;
  assert.match(s, /export const a_1Table = /);
  assert.match(s, /export const a1Table = /);
  assert.match(s, /tables: \[a_1Table, a1Table\]/);
});

test("the checker names each problem", () => {
  const p = (tables: unknown) => dataProblems({ tables }).join("\n");
  assert.match(p([{ name: "Item", columns: [{ name: "a", type: "text" }] }]), /lower-case letters/);
  assert.match(p([items, items]), /"item" is used twice/);
  assert.match(p([{ name: "t", columns: [] }]), /a list of 1 to 40/);
  assert.match(p([{ name: "t", columns: [{ name: "id", type: "text" }] }]), /"id" is the table's own key/);
  assert.match(p([{ name: "t", columns: [{ name: "a", type: "text" }, { name: "a", type: "whole" }] }]), /"a" is used twice/);
  assert.match(p([{ name: "t", columns: [{ name: "a", type: "blob" }] }]), /must be one of text, whole, number, yesno, date/);
  assert.match(p([{ name: "t", columns: [{ name: "a", type: "whole", default: "x" }] }]), /must be a number for a whole column/);
  assert.match(p([{ name: "t", columns: [{ name: "a", type: "date", default: 1 }] }]), /a date has no default/);
  assert.match(p([{ name: "t", columns: [{ name: "a", type: "text", optional: true, default: "x" }] }]), /an optional column has none/);
  assert.equal(dataProblems({ tables: [items] }).length, 0);
  assert.ok(validateDesign(withData()).ok && !validateDesign(withData([{ name: "X", columns: [] }])).ok);
});
