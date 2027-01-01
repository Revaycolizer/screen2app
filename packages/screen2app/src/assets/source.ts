// The generator's own files (the UI kit, labels, the icon font). Read from disk where there is one (Node, Bun); an app window
// has none, so it registers an embedded copy first (useEmbeddedAssets, made by bin/prepare.ts).
// Node's modules are fetched with getBuiltinModule, not imported: a native build refuses any `node:` import.
import { fromBase64 } from "./base64.ts";
import type { Assets } from "./types.ts";

type Fs = typeof import("node:fs");
type Url = typeof import("node:url");
type Embedded = { text: Record<string, string>; binary: Record<string, string> };

const builtin = <T>(name: string): T | undefined => (globalThis as { process?: { getBuiltinModule?: (n: string) => unknown } }).process?.getBuiltinModule?.(name) as T | undefined;
let embedded: Embedded | null = null;

/** an app window: serve the generator's files from this copy instead of the disk (null goes back to the disk) */
export const useEmbeddedAssets = (text: Record<string, string> | null, binary: Record<string, string> = {}) => { embedded = text ? { text, binary } : null; };

const dir = (d: string) => d.replace(/\/+$/, "") + "/";
const under = (e: Embedded, d: string) => [...new Set([...Object.keys(e.text), ...Object.keys(e.binary)].filter((k) => k.startsWith(dir(d))).map((k) => k.slice(dir(d).length).split("/")[0]))].sort();
const missing = (p: string) => new Error(`the generator's file is not available here: ${p}`);

function fromEmbedded(e: Embedded): Assets {
  return {
    text: (p) => { if (!(p in e.text)) throw missing(p); return e.text[p]; },
    bytes: (p) => { if (!(p in e.binary)) throw missing(p); return fromBase64(e.binary[p]); },
    exists: (p) => p in e.text || p in e.binary || under(e, p).length > 0,
    isDir: (p) => under(e, p).length > 0,
    list: (d) => under(e, d),
  };
}

function fromDisk(fs: Fs): Assets {
  return {
    text: (p) => fs.readFileSync(p, "utf8"),
    bytes: (p) => new Uint8Array(fs.readFileSync(p)),
    exists: (p) => fs.existsSync(p),
    isDir: (p) => fs.existsSync(p) && fs.statSync(p).isDirectory(),
    list: (d) => fs.readdirSync(d).sort(),
  };
}

const current = (): Assets => {
  if (embedded) return fromEmbedded(embedded);
  const fs = builtin<Fs>("node:fs");
  if (!fs) throw new Error("no disk and no embedded copy of the generator's files: call useEmbeddedAssets first");
  return fromDisk(fs);
};

export const assets: Assets = {
  text: (p) => current().text(p),
  bytes: (p) => current().bytes(p),
  exists: (p) => current().exists(p),
  isDir: (p) => current().isDir(p),
  list: (d) => current().list(d),
};

/** `screen2app/labels/en.json` -> where it is: a full path on disk, the same text in a window */
export const pkg = (p: string): string => {
  const url = builtin<Url>("node:url");
  return embedded || !url ? p : url.fileURLToPath(new URL("../../../", import.meta.url)) + p;
};
