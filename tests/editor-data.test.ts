// The editor's Data section: tables and columns are edited through ops that the generator's own rules check.
import { test } from "node:test";
import assert from "node:assert/strict";
import { generate } from "../packages/screen2app/src/index.ts";
import { addColumn, addTable, removeColumn, removeTable, renameTable, setColumn, setPublic, tablesOf } from "../packages/editor/src/ops/data.ts";
import type { Design } from "../packages/editor/src/ops/types.ts";
import { pantry } from "./helpers/data.ts";

const d0 = () => pantry() as Design;
const schema = (d: Design) => generate(d as never, { target: "one", pageSize: 2 }).files.get("db/schema.ts");

test("a first table appears with a free name and one text column, and the generator writes it", () => {
  const d = addTable(d0());
  assert.deepEqual(tablesOf(d), [{ name: "table_1", columns: [{ name: "name", type: "text" }] }]);
  assert.match(schema(d)!, /export const table_1Table = table\("table_1"\)/);
  assert.equal(tablesOf(addTable(d))[1].name, "table_2");
  assert.equal(schema(d0()), undefined, "a design with no tables has no schema");
});

test("columns are added with free names, typed, and changed; a default that no longer fits is dropped", () => {
  let d = renameTable(addTable(d0()), 0, "item");
  d = addColumn(d, 0);
  assert.equal(tablesOf(d)[0].columns[1].name, "column_1");
  d = setColumn(d, 0, 1, { name: "quantity", type: "whole", default: 1 });
  assert.deepEqual(tablesOf(d)[0].columns[1], { name: "quantity", type: "whole", default: 1 });
  assert.match(schema(d)!, /quantity: integer\(\)\.default\(1\),/);
  d = setColumn(d, 0, 1, { type: "text" });
  assert.equal(tablesOf(d)[0].columns[1].default, undefined, "1 is not text");
  d = setColumn(setColumn(d, 0, 1, { default: "x" }), 0, 1, { optional: true });
  assert.deepEqual(tablesOf(d)[0].columns[1], { name: "quantity", type: "text", optional: true }, "an optional column has no default");
  d = setColumn(d, 0, 1, { optional: false, unique: true });
  assert.equal(tablesOf(d)[0].columns[1].optional, undefined);
  assert.match(schema(d)!, /quantity: string\(\)\.unique\(\),/);
  d = setColumn(setColumn(d, 0, 1, { default: "a" }), 0, 1, { default: null });
  assert.equal(tablesOf(d)[0].columns[1].default, undefined);
});

test("a table is public or private, and removing every table removes the block", () => {
  let d = setPublic(addTable(d0()), 0, true);
  assert.match(schema(d)!, /\.public\(\)/);
  d = setPublic(d, 0, false);
  assert.match(schema(d)!, /\.private\(\)/);
  assert.equal("public" in tablesOf(d)[0], false);
  d = removeTable(d, 0);
  assert.equal("data" in d, false);
  assert.deepEqual(JSON.parse(JSON.stringify(d)), JSON.parse(JSON.stringify(d0())), "back to the design it was");
});

test("a bad edit is refused with the reason and the design is left as it was", () => {
  let d = renameTable(addTable(d0()), 0, "item");
  const before = JSON.stringify(d);
  assert.throws(() => renameTable(d, 0, "Item"), /^Error: table 1, name: must be lower-case letters/);
  assert.throws(() => setColumn(d, 0, 0, { name: "id" }), /^Error: table 1, column 1, name: "id" is the table's own key/);
  assert.throws(() => setColumn(d, 0, 0, { type: "blob" as never }), /must be one of text, whole/);
  assert.throws(() => removeColumn(d, 0, 0), /a list of 1 to 40/);
  assert.throws(() => renameTable(addTable(d), 1, "item"), /"item" is used twice/);
  assert.equal(JSON.stringify(d), before);
  d = addColumn(d, 0);
  assert.equal(tablesOf(removeColumn(d, 0, 1))[0].columns.length, 1);
});
