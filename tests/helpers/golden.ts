// Readers for tests/golden: recorded output of the generator (paths, hashes), so tests never need a built app.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const dir = new URL("../golden/", import.meta.url).pathname;
const lines = (f: string) => readFileSync(join(dir, f), "utf8").split("\n").filter(Boolean);

export const sha = (text: string | Uint8Array): string => createHash("sha256").update(text).digest("hex");

/** chunks `<prefix>.<k>.<ext>` joined in order */
function chunked(prefix: string, ext: string): string[] {
  const out: string[] = [];
  for (let k = 0; existsSync(join(dir, `${prefix}.${k}.${ext}`)); k++) out.push(...lines(`${prefix}.${k}.${ext}`));
  return out;
}

/** file paths of a generated app, without the marker */
export const list = (name: string): string[] => chunked(`${name}.files`, "txt");

/** "path mode sha256" per file of a generated app (mode is 644 or 755) */
export const tree = (name: string): string[] => chunked(`tree.${name}`, "sha256");

/** sha256 of the generated net.ts of an example */
export const netSha = (name: string): string => lines(`net.${name}.sha256`)[0];

/** file name -> sha256 of the pantry ui/ folder */
export const uiShas = (): Map<string, string> => new Map(lines("ui.sha256").map((l) => l.split(" ") as [string, string]));

/** the same listing for a real folder, to compare with `tree(name)` */
export function treeOf(root: string): string[] {
  const out: string[] = [];
  const walk = (d: string) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else out.push(`${p.slice(root.length + 1)} ${statSync(p).mode & 0o111 ? "755" : "644"} ${sha(readFileSync(p))}`);
    }
  };
  walk(root);
  return out.sort();
}
