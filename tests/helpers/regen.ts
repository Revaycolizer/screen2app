// Regenerate scenario for merge tests: pantry v1 -> base, hand-edited copy -> ours, edited design -> theirs.
import { cpSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { generateToDir } from "../../packages/screen2app/src/index.ts";
import { mkTmp } from "./tmp.ts";

export const SCREEN = "screens/DetailScreen.tsx";
const root = new URL("../..", import.meta.url).pathname;
export type Doc = { groups: { id: string; items: Record<string, unknown>[] }[] };
type Opts = { design?: (doc: Doc) => void; hand?: (dir: string) => void; noHand?: boolean };

export const edit = (dir: string, f: string, fn: (s: string) => string) => writeFileSync(join(dir, f), fn(readFileSync(join(dir, f), "utf8")));
export const group = (doc: Doc, id: string) => doc.groups.find((g) => g.id === id)!;
export const read = (dir: string, f = SCREEN) => readFileSync(join(dir, f), "utf8");
export const count = (s: string, needle: string) => s.split(needle).length - 1;

/** a hand edit: a renamed label and a hand-added line */
export function handEdit(dir: string) {
  edit(dir, SCREEN, (s) => s.replace('label="Use one"', 'label="Use one now"').replace("  const go = useGo();\n", '  const go = useGo();\n  console.info("detail opened"); // hand-added\n'));
}

export function scenario(o: Opts = {}) {
  const tmp = process.env.TMPDIR ?? "/tmp";
  const dir = mkTmp(join(tmp, "s2a-"));
  const design = () => JSON.parse(readFileSync(join(root, "examples/pantry/design.json"), "utf8")) as Doc;
  const opt = { target: "one", pageSize: 2 };
  generateToDir(design(), join(dir, "v1"), opt);
  cpSync(join(dir, "v1"), join(dir, "ours"), { recursive: true });
  if (!o.noHand) handEdit(join(dir, "ours"));
  o.hand?.(join(dir, "ours"));
  const doc = design();
  o.design?.(doc);
  generateToDir(doc, join(dir, "theirs"), opt);
  return { dir, base: join(dir, "v1.base"), ours: join(dir, "ours"), theirs: join(dir, "theirs") };
}
