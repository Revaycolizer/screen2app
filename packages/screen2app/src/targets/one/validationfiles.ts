// Standard Schema inputs of the emitter: the --schemas file (line cap, literal-key scan, imports) and --deps.
import { existsSync, readFileSync } from "node:fs";
import { MAX_LINES } from "../../core/write.ts";

/** pins offered in the "add --deps" hint (the versions this repo tested) */
const KNOWN: Record<string, string> = { zod: "4.6.7", valibot: "1.6.0", arktype: "3.0.6" };
const EXACT = /^\d+\.\d+\.\d+([-+][\w.-]+)?$/;

export type Deps = Record<string, string>;

/** `name@ver` list -> name: ver; every version must be exact (a pinned install) */
export function parseDeps(list: string[] = []): Deps {
  const out: Deps = {};
  for (const d of list) {
    const at = d.lastIndexOf("@");
    const name = at > 0 ? d.slice(0, at) : d;
    const ver = at > 0 ? d.slice(at + 1) : "";
    if (!EXACT.test(ver)) throw new Error(`--deps ${d}: needs an exact version, like ${name}@${KNOWN[name] ?? "1.2.3"}`);
    out[name] = ver;
  }
  return out;
}

/** reads the schemas file; refuses a missing file or one that would not fit the line cap once copied */
export function readSchemas(path: string): string {
  if (!existsSync(path)) throw new Error(`--schemas file not found: ${path}`);
  const text = readFileSync(path, "utf8").replace(/\r\n?/g, "\n").replace(/\n*$/, "\n");
  const lines = text.split("\n").length - 1;
  if (lines > MAX_LINES) throw new Error(`schemas file has ${lines} lines; max ${MAX_LINES}; split it`);
  const rel = /(?:\bfrom\s*|\bimport\s*\(?\s*)["'](\.[^"']*)["']/.exec(text);
  if (rel) throw new Error(`schemas file imports '${rel[1]}': it is copied alone, so inline that module (or import a package)`);
  return text;
}

/** package names imported by bare specifier (`zod`, `@scope/pkg`); relative, absolute and node: are skipped */
export function bareImports(text: string): string[] {
  const found = new Set<string>();
  for (const m of text.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)["']([^"']+)["']/g)) {
    const spec = m[1];
    if (/^[./]/.test(spec) || spec.startsWith("node:")) continue;
    found.add(spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0]);
  }
  return [...found].sort();
}

export function checkDeps(text: string, deps: Deps): void {
  for (const name of bareImports(text)) {
    if (!(name in deps)) throw new Error(`schemas file imports '${name}': add --deps ${name}@${KNOWN[name] ?? "<version>"}`);
  }
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** true when `name` is a literal key: `"name":` / `'name':` or an unquoted identifier `name:` */
export function hasKey(text: string, name: string): boolean {
  const quoted = new RegExp(`(["'])${esc(name)}\\1\\s*:`);
  const bare = /^[A-Za-z_$][\w$]*$/.test(name) && new RegExp(`(^|[\\s,{])${esc(name)}\\s*:`, "m");
  return quoted.test(text) || (bare !== false && bare.test(text));
}

export function packageJson(title: string, deps: Deps): string {
  const name = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "app";
  const sorted = Object.fromEntries(Object.entries(deps).sort(([a], [b]) => a.localeCompare(b)));
  return JSON.stringify({ name, private: true, type: "module", dependencies: sorted }, null, 2);
}
