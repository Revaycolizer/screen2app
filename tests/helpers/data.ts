// Fixtures for the data tests: the Pantry design, and a table that uses every kind of column.
import { readFileSync } from "node:fs";
import { root } from "./cli-io.ts";

export const pantry = () => JSON.parse(readFileSync(root + "examples/pantry/design.json", "utf8"));
export const items = { name: "item", columns: [
  { name: "name", type: "text" },
  { name: "storage", type: "text", default: "pantry" },
  { name: "quantity", type: "whole", default: 1 },
  { name: "best_before", type: "date", optional: true },
  { name: "opened", type: "yesno", default: false },
  { name: "barcode", type: "text", unique: true, optional: true },
  { name: "weight", type: "number", optional: true },
] };
export const withData = (tables: unknown[] = [items]) => ({ ...pantry(), data: { tables } });
