// Per-file and per-directory merge. Adapter files merge by block key, the rest as plain text.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { checkKeys, mergeNode } from "./keyed.ts";
import { followRenames } from "./renames.ts";
import { merge3Lines } from "./lines3.ts";
import { conflict } from "./markers.ts";
import type { Adapter, Result } from "./types.ts";

const lines = (s: string) => s.split("\n");

export function mergeText(base: string, ours: string, theirs: string, adapter: Adapter | null, path = ""): Result {
  const [pb, po, pt] = adapter?.handles(path) ? [base, ours, theirs].map(adapter.parse) : [];
  if (pb) [checkKeys(pb, "base"), checkKeys(po, "ours"), checkKeys(pt, "theirs")];
  if (ours === base) return { text: theirs, conflicts: 0 };
  if (theirs === base || theirs === ours) return { text: ours, conflicts: 0 };
  if (adapter && pb) {
    const [n, conflicts] = mergeNode(pb, po, pt);
    return { text: adapter.print(n), conflicts };
  }
  const r = merge3Lines(lines(base), lines(ours), lines(theirs));
  return { text: r.lines.join("\n"), conflicts: r.conflicts };
}

const SKIP = new Set(["node_modules", "dist", ".one", ".next", ".git", ".screen2app"]);   // .screen2app: marker file or state folder

/** true when the bytes are valid utf8 without NUL (a lossless text round trip) */
export const isText = (b: Buffer) => !b.includes(0) && Buffer.from(b.toString("utf8")).equals(b);

/** relative path -> text, for every text file below `dir` (build output and vendor folders skipped) */
export function readTree(dir: string, rel = ""): Map<string, string> {
  const m = new Map<string, string>();
  for (const e of readdirSync(join(dir, rel), { withFileTypes: true })) {
    const p = rel ? `${rel}/${e.name}` : e.name;
    if (e.isSymbolicLink() || SKIP.has(e.name)) continue;   // never follow links: they can point outside the tree
    if (e.isDirectory()) {
      readTree(dir, p).forEach((v, k) => m.set(k, v));
    } else if (e.isFile()) {
      const buf = readFileSync(join(dir, p));
      if (isText(buf)) m.set(p, buf.toString("utf8"));   // binaries are never merged or rewritten
    }
  }
  return m;
}

export type TreeResult = { files: Map<string, string>; conflicts: number; conflicted: string[] };

/** merges whole trees (maps of path -> text); a missing file counts as a one-sided delete or add */
export function mergeTrees(base0: Map<string, string>, ours0: Map<string, string>, theirs: Map<string, string>, adapter: Adapter | null): TreeResult {
  const [base, ours] = followRenames(base0, ours0, theirs, adapter?.key);
  const files = new Map<string, string>();
  let conflicted: string[] = [];
  let conflicts = 0;
  const paths = [...new Set([...base.keys(), ...ours.keys(), ...theirs.keys()])].sort();
  for (const p of paths) {
    const [b, o, t] = [base.get(p), ours.get(p), theirs.get(p)];
    let r: Result | null = null;
    if (b !== undefined && o !== undefined && t !== undefined) r = mergeText(b, o, t, adapter, p);
    else if (o === undefined && t === undefined) continue;
    else if (b === undefined) r = o === undefined ? { text: t!, conflicts: 0 } : t === undefined || t === o ? { text: o, conflicts: 0 } : { text: conflict(lines(o), lines(t)).join("\n") + "\n", conflicts: 1 };
    else if (o === undefined) r = t === b ? null : { text: conflict([], lines(t!)).join("\n") + "\n", conflicts: 1 };
    else r = o === b ? null : { text: conflict(lines(o), []).join("\n") + "\n", conflicts: 1 };
    if (!r) continue;
    files.set(p, r.text);
    if (r.conflicts) [conflicts, conflicted] = [conflicts + r.conflicts, [...conflicted, p]];
  }
  return { files, conflicts, conflicted };
}

export const mergeDirs = (base: string, ours: string, theirs: string, adapter: Adapter | null) =>
  mergeTrees(readTree(base), readTree(ours), readTree(theirs), adapter);
