// Command line -> flags + generator options. A bad flag throws UsageError (exit 1).
import { existsSync } from "node:fs";
import { resolve } from "node:path";

export class UsageError extends Error {}
const BOOL = ["force", "offline", "quiet", "json", "plain", "build", "verify", "fresh"];
const VALUE = ["out", "target", "page-size", "labels", "icon-font-css", "icon-font-family", "font-css", "client", "validator", "schemas", "deps", "attempts", "install-timeout", "fetch-timeout", "native", "app-name", "android-id", "data-url", "icon-font-file"];
const DEP = /^(@[\w.-]+\/)?[\w.-]+@[\w.^~<>=*|-]+$/;

export type Flags = { bool: Record<string, boolean>; val: Record<string, string>; rest: string[] };

export function parseArgs(argv: string[]): Flags {
  const f: Flags = { bool: {}, val: {}, rest: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) { f.rest.push(a); continue; }
    const k = a.slice(2);
    if (BOOL.includes(k)) f.bool[k] = true;
    else if (!VALUE.includes(k)) throw new UsageError(`unknown flag ${a}`);
    else if (i + 1 >= argv.length) throw new UsageError(`${a} needs a value`);
    else f.val[k] = argv[++i];
  }
  return f;
}

const num = (f: Flags, k: string, d: number, min: number) => {
  const v = f.val[k] === undefined ? d : Number(f.val[k]);
  if (!Number.isFinite(v) || v < min) throw new UsageError(`--${k} must be a number >= ${min}`);
  return v;
};

/** the retry knobs: `--attempts`, seconds for the two timeouts */
export const netFlags = (f: Flags) => ({
  attempts: Math.floor(num(f, "attempts", 5, 1)),
  installTimeoutMs: num(f, "install-timeout", 120, 1) * 1000,
  fetchTimeoutMs: num(f, "fetch-timeout", 15, 1) * 1000,
});

/** options.extra.validation = {validator?, schemas?: path as given, deps?: name@ver[]}; undefined when none is set */
export function validationExtra(f: Flags) {
  const { validator, schemas, deps } = f.val;
  if (validator && !["builtin", "standard-schema"].includes(validator)) throw new UsageError(`--validator must be builtin or standard-schema, not ${validator}`);
  if (schemas && !existsSync(resolve(schemas))) throw new UsageError(`--schemas ${schemas}: file not found`);
  const list = deps?.split(",").map((d) => d.trim()).filter(Boolean);
  for (const d of list ?? []) if (!DEP.test(d)) throw new UsageError(`--deps ${d}: expected name@version`);
  if (!validator && !schemas && !list) return undefined;
  return { ...(validator ? { validator } : {}), ...(schemas ? { schemas } : {}), ...(list ? { deps: list } : {}) };
}
