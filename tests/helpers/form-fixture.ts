// Shared by tests/form-*.test.ts: ledger with x-validate added in memory, schemas files in $TMPDIR.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { generate } from "../../packages/screen2app/src/index.ts";
import { mkTmp } from "./tmp.ts";

export const root = new URL("../..", import.meta.url).pathname;
export type Item = Record<string, unknown>;
export type Doc = { groups: { id: string; items: Item[] }[] };
/** the design as it was before x-validate was added (examples/ledger/design.json now ships with rules) */
export const design = (name = "ledger"): Doc => JSON.parse(readFileSync(join(root, `examples/${name}/design.json`), "utf8"), (k, v) => (k === "x-validate" ? undefined : v));
export const item = (doc: Doc, id: string): Item => doc.groups.flatMap((g) => g.items).find((i) => i.id === id)!;
export const tmp = (): string => mkTmp(join(process.env.TMPDIR ?? "/tmp", "form-"));
export const gen = (doc: unknown, validation?: object) =>
  generate(doc, { target: "one", pageSize: 2, extra: validation ? { validation } : {} });

/** ledger whose amount field is validated by `x`, optionally a note and a date too */
export function withRules(x: unknown, more: Record<string, unknown> = {}): Doc {
  const doc = design();
  item(doc, "amt-field")["x-validate"] = x;
  for (const [id, v] of Object.entries(more)) item(doc, id)["x-validate"] = v;
  return doc;
}

/** writes a schemas file; `body` is the text, returns its path */
export function schemasFile(body: string): string {
  const p = join(tmp(), "schemas.ts");
  writeFileSync(p, body);
  return p;
}
