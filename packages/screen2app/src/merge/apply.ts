// Applies a merge result to a folder without ever deleting it: only changed paths are written
// (temp file + rename, so a crash leaves the old file), deletes are explicit, and anything the
// merge did not read (node_modules, .one, dist, binaries) is not touched.
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join, sep } from "node:path";
import { isText } from "./files.ts";
import { MergeError } from "./types.ts";

/** writes `data` to `path` atomically; false when the file already has exactly these bytes */
export function writeAtomic(path: string, data: string | Buffer): boolean {
  const bytes = typeof data === "string" ? Buffer.from(data) : data;
  if (existsSync(path) && readFileSync(path).equals(bytes)) return false;
  mkdirSync(dirname(path), { recursive: true });
  const tmp = join(dirname(path), `.s2a-${process.pid}-${Date.now()}.tmp`);
  try {
    writeFileSync(tmp, bytes);
    renameSync(tmp, path);
  } catch (e) {
    rmSync(tmp, { force: true });
    throw e;
  }
  return true;
}

/** refuses an output inside vendor or VCS folders */
export function checkOut(out: string, sep: string) {
  const bad = out.split(sep).find((s) => s === ".git" || s === "node_modules");
  if (bad) throw new MergeError(`refusing to write into ${bad}: ${out}`);
}

/** throws when `p` below `out` passes through a symlink (any component) or resolves outside realpath(out) */
export function checkInside(out: string, p: string): void {
  const root = realpathSync(out);
  let cur = out;
  for (const seg of p.split("/")) {
    cur = join(cur, seg);
    let st;
    try { st = lstatSync(cur); } catch { return; }   // the rest does not exist yet
    if (st.isSymbolicLink()) throw new MergeError(`refusing to write through a symlink: ${join(out, p)}`);
    const real = realpathSync(cur);
    if (real !== root && !real.startsWith(root + sep)) throw new MergeError(`refusing to write outside ${root}: ${join(out, p)}`);
  }
}

/** writes merged text files into `out`; removes only `gone` paths. Returns [written, deleted]. */
export function applyTree(out: string, files: Map<string, string>, gone: Iterable<string>): [number, number] {
  let written = 0;
  let deleted = 0;
  mkdirSync(out, { recursive: true });
  const gone2 = [...gone];
  for (const p of [...files.keys(), ...gone2]) checkInside(out, p);   // all checked before the first write
  for (const [p, text] of files) {
    const f = join(out, p);
    if (existsSync(f) && !isText(readFileSync(f))) continue;   // never overwrite a binary
    if (writeAtomic(f, text)) written++;
  }
  for (const p of gone2) {
    const f = join(out, p);
    if (!files.has(p) && existsSync(f) && isText(readFileSync(f))) [unlinkSync(f), deleted++];
  }
  return [written, deleted];
}
