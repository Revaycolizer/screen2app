// Reads the `components/` folder beside a design file: text files only, no links, bounded in count and size.
import { existsSync, lstatSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

const TEXT = /\.(tsx?|jsx?|css|json|svg)$/;
export const MAX_FILES = 200;
export const MAX_BYTES = 2_000_000;

/** `components/...` path -> text, for every file under `<design folder>/components` */
export function readComponentFiles(designFile: string): Record<string, string> {
  const root = join(dirname(designFile), "components");
  const out: Record<string, string> = {};
  let bytes = 0;
  const walk = (dir: string, rel: string) => {
    for (const name of readdirSync(dir).sort()) {
      if (name.startsWith(".")) continue;
      const full = join(dir, name);
      const st = lstatSync(full);
      if (st.isSymbolicLink()) continue;
      if (st.isDirectory()) { walk(full, `${rel}/${name}`); continue; }
      if (!TEXT.test(name)) continue;
      bytes += st.size;
      if (Object.keys(out).length >= MAX_FILES || bytes > MAX_BYTES) throw new Error(`components/ is too large (at most ${MAX_FILES} files and ${MAX_BYTES / 1e6} MB)`);
      out[`${rel}/${name}`] = readFileSync(full, "utf8");
    }
  };
  if (existsSync(root) && lstatSync(root).isDirectory()) walk(root, "components");
  return out;
}
