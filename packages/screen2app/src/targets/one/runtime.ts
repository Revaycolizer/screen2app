// Copies the runtime folders verbatim into the app: the UI kit (this target's own asset) and
// the standalone resilience, pagination and motion packages. Byte-identical on every regeneration.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

export type RuntimeDirs = { ui: string; resilience: string; pagination: string; motion: string };

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

/** defaults: ./runtime/ui and the sibling packages in this monorepo (override per call) */
export const defaultRuntime = (): RuntimeDirs => ({
  ui: here("./runtime/ui/"),
  resilience: here("../../../../resilience/"),
  pagination: here("../../../../pagination/"),
  motion: here("../../../../motion/"),
});

/** source files only: no docs, manifests or tests travel into the app */
const SHIP = /\.(ts|tsx)$/;

function walk(dir: string): string[] {
  return readdirSync(dir)
    .sort()
    .flatMap((name) => {
      const p = join(dir, name);
      return statSync(p).isDirectory() ? walk(p) : SHIP.test(name) && !/\.test\.tsx?$/.test(name) ? [p] : [];
    });
}

export function copyRuntime(dirs: Record<string, string>): Map<string, string> {
  const out = new Map<string, string>();
  for (const [dest, src] of Object.entries(dirs).sort(([a], [b]) => a.localeCompare(b))) {
    for (const file of walk(src)) out.set(`${dest}/${relative(src, file).split("\\").join("/")}`, readFileSync(file, "utf8"));
  }
  return out;
}
