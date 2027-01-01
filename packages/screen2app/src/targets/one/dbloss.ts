// What a change to the design's tables would lose when One applies it. One writes a renamed column as a drop and an add, and a
// drop copies only the columns that remain, so the data in a removed or renamed column is gone. Read from the generated db/schema.ts.
import { SCHEMA_FILE } from "./dbschema.ts";

/** table -> its columns, read from a generated schema file (its format is ours: `table("name")` then one column per line) */
export function columnsOf(schema: string): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  for (const block of schema.split(/^export const \w+ = table\(/m).slice(1)) {
    const name = /^"([^"]+)"/.exec(block)?.[1];
    const body = /\.columns\(\{\n([\s\S]*?)\n  \}\)/.exec(block)?.[1] ?? "";
    if (name) out.set(name, new Set([...body.matchAll(/^    (\w+): /gm)].map((m) => m[1])));
  }
  return out;
}

/** "table" for a table that is gone, "table.column" for a column that is gone */
export function lostBetween(before: string, after: string): string[] {
  const [was, now] = [columnsOf(before), columnsOf(after)];
  return [...was].flatMap(([t, cols]) => (now.has(t) ? [...cols].filter((c) => !now.get(t)!.has(c)).map((c) => `${t}.${c}`) : [t]));
}

/** warnings for a merge: the tables and columns the new design no longer has */
export function dataWarnings(base: Map<string, string>, theirs: Map<string, string>): string[] {
  const [b, t] = [base.get(SCHEMA_FILE), theirs.get(SCHEMA_FILE)];
  if (b === undefined) return [];
  const lost = lostBetween(b, t ?? "");
  return lost.length ? [`${SCHEMA_FILE} no longer has ${lost.join(", ")}: applying that migration loses the data in them (a renamed column counts: One drops the old one and adds the new one). Read the migration that \`one data generate\` writes before you run \`one data migrate\``] : [];
}
